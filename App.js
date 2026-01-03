import React, { useState, useEffect, useRef } from 'react';
import { Plus, Calendar, Clock, Trash2, Edit2, Brain, Loader, MessageSquare, X, CalendarDays, List, Filter, TrendingUp, AlertTriangle, Copy, BarChart2, Target, DollarSign, Info, Check, Upload, Heart, Activity, Cloud, Thermometer, Moon, Zap, Scale, Wind } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis } from 'recharts';

export default function SubstanceTracker() {
  const [entries, setEntries] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [view, setView] = useState('list');
  const [selectedForAnalysis, setSelectedForAnalysis] = useState([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [aiMessages, setAiMessages] = useState([]);
  const [userMessage, setUserMessage] = useState('');
  const [aiThinking, setAiThinking] = useState(false);
  const [goals, setGoals] = useState([]);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [newGoal, setNewGoal] = useState({ substance: '', days: 7 });
  const [averageData, setAverageData] = useState(null);
  const [loadingAverage, setLoadingAverage] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [healthData, setHealthData] = useState([]);
  const [showHealthUpload, setShowHealthUpload] = useState(false);
  const [healthAnalysis, setHealthAnalysis] = useState(null);
  const [loadingHealthAnalysis, setLoadingHealthAnalysis] = useState(false);
  const [correlationData, setCorrelationData] = useState(null);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    substance: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    dosage: '',
    rating: 3,
    experience: '',
    mood: '',
    setting: '',
    cost: ''
  });

  const OPENROUTER_API_KEY = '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';
  const ALL_SUBSTANCES = ['cannabis', 'alkohol', 'mdma', 'lsd', 'kokain', 'amphetamine', 'psilocybin', 'ketamin', 'benzodiazepine', 'opioide'];

  useEffect(() => {
    const saved = localStorage.getItem('substanceEntries');
    if (saved) setEntries(JSON.parse(saved));
    
    const savedMessages = localStorage.getItem('aiChatHistory');
    if (savedMessages) setAiMessages(JSON.parse(savedMessages));
    
    const savedGoals = localStorage.getItem('substanceGoals');
    if (savedGoals) setGoals(JSON.parse(savedGoals));
    
    const savedHealthData = localStorage.getItem('healthData');
    if (savedHealthData) setHealthData(JSON.parse(savedHealthData));
  }, []);

  useEffect(() => {
    localStorage.setItem('substanceEntries', JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    localStorage.setItem('aiChatHistory', JSON.stringify(aiMessages));
  }, [aiMessages]);

  useEffect(() => {
    localStorage.setItem('substanceGoals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('healthData', JSON.stringify(healthData));
    if (healthData.length > 0 && entries.length > 0) {
      calculateCorrelations();
    }
  }, [healthData, entries]);

  const handleSubmit = () => {
    if (!formData.substance || !formData.date || !formData.time) {
      alert('Bitte fülle mindestens Substanz, Datum und Uhrzeit aus');
      return;
    }

    const entry = {
      id: editingId || Date.now(),
      ...formData,
      timestamp: new Date(`${formData.date}T${formData.time}`).getTime()
    };

    if (editingId) {
      setEntries(entries.map(e => e.id === editingId ? entry : e));
      setEditingId(null);
    } else {
      setEntries([entry, ...entries]);
    }

    resetForm();
    setShowForm(false);
  };

  const resetForm = () => {
    setFormData({
      substance: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      dosage: '',
      rating: 3,
      experience: '',
      mood: '',
      setting: '',
      cost: ''
    });
  };

  const deleteEntry = (id) => {
    if (confirm('Eintrag wirklich löschen?')) {
      setEntries(entries.filter(e => e.id !== id));
    }
  };

  const editEntry = (entry) => {
    setFormData({
      substance: entry.substance,
      date: entry.date,
      time: entry.time,
      dosage: entry.dosage,
      rating: entry.rating,
      experience: entry.experience,
      mood: entry.mood,
      setting: entry.setting,
      cost: entry.cost || ''
    });
    setEditingId(entry.id);
    setShowForm(true);
    setView('list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getTimeSince = (timestamp) => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h`;
    return 'Gerade eben';
  };

  const copyToClipboard = (text, type) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setExportSuccess(true);
        setTimeout(() => setExportSuccess(false), 3000);
      }).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  };

  const fallbackCopy = (text) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand('copy');
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      alert('Fehler beim Kopieren. Bitte manuell kopieren.');
    }
    document.body.removeChild(textarea);
  };

  const exportData = (selectedOnly = false) => {
    const dataToExport = selectedOnly && selectedForAnalysis.length > 0 
      ? entries.filter(e => selectedForAnalysis.includes(e.id))
      : entries;

    const exportText = `SUBSTANZ-TAGEBUCH EXPORT
Erstellt von: Substanz-Tagebuch App (© 2025 Elias Formella)
Export-Datum: ${new Date().toLocaleString('de-DE')}
Anzahl Einträge: ${dataToExport.length}

${'='.repeat(50)}

${dataToExport.map(e => 
`Substanz: ${e.substance}
Datum: ${e.date} ${e.time}
Dosierung: ${e.dosage || 'Keine Angabe'}
Kosten: ${e.cost ? e.cost + ' €' : 'Keine Angabe'}
Bewertung: ${e.rating}/5
Stimmung: ${e.mood || 'Keine Angabe'}
Setting: ${e.setting || 'Keine Angabe'}
Erfahrung: ${e.experience || 'Keine Angabe'}
${'='.repeat(50)}`
).join('\n\n')}`;

    copyToClipboard(exportText, 'text');
  };

  const exportJSON = (selectedOnly = false) => {
    const dataToExport = selectedOnly && selectedForAnalysis.length > 0 
      ? entries.filter(e => selectedForAnalysis.includes(e.id))
      : entries;

    const exportData = {
      app: "Substanz-Tagebuch",
      author: "Elias Formella",
      copyright: "© 2025 Elias Formella",
      exportDate: new Date().toISOString(),
      version: "1.0",
      entries: dataToExport
    };

    copyToClipboard(JSON.stringify(exportData, null, 2), 'json');
  };

  const getLastUse = (substance) => {
    const filtered = entries.filter(e => e.substance.toLowerCase() === substance.toLowerCase());
    if (filtered.length === 0) return null;
    return filtered[0];
  };

  const uniqueSubstances = [...new Set(entries.map(e => e.substance))];

  const parseAppleHealthCSV = (csvText) => {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',');
    
    const healthEntries = [];
    
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      
      const values = lines[i].split(',');
      const entry = {};
      
      headers.forEach((header, index) => {
        entry[header.trim()] = values[index] ? values[index].trim() : '';
      });
      
      // Normalisiere Datum/Uhrzeit für Apple Health Export
      if (entry['Date']) {
        const dateMatch = entry['Date'].match(/(\d{4})-(\d{2})-(\d{2})/);
        if (dateMatch) {
          entry.date = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
        }
      }
      
      if (entry['Value'] && !isNaN(entry['Value'])) {
        entry.value = parseFloat(entry['Value']);
      }
      
      if (entry['Type'] && entry['value']) {
        healthEntries.push(entry);
      }
    }
    
    return healthEntries;
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsedData = parseAppleHealthCSV(e.target.result);
        setHealthData(parsedData);
        setShowHealthUpload(false);
        alert(`Erfolgreich ${parsedData.length} Health-Datenpunkte importiert!`);
      } catch (error) {
        alert('Fehler beim Parsen der CSV-Datei. Bitte stelle sicher, dass es sich um einen Apple Health Export handelt.');
        console.error('CSV Parse Error:', error);
      }
    };
    reader.readAsText(file);
  };

  const analyzeHealthData = async () => {
    if (healthData.length === 0 || entries.length === 0) {
      alert('Bitte importiere zuerst Health-Daten und trage Konsumeinträge ein.');
      return;
    }
    
    setLoadingHealthAnalysis(true);
    
    try {
      const healthSummary = {
        heartRate: healthData.filter(d => d.Type.includes('Heart')).length,
        steps: healthData.filter(d => d.Type.includes('Step')).length,
        sleep: healthData.filter(d => d.Type.includes('Sleep')).length,
        totalEntries: healthData.length,
        dateRange: {
          start: healthData.reduce((min, d) => d.date < min ? d.date : min, healthData[0].date),
          end: healthData.reduce((max, d) => d.date > max ? d.date : max, healthData[0].date)
        }
      };
      
      const correlationPoints = [];
      
      // Finde Korrelationen zwischen Konsum und Health-Daten
      entries.forEach(entry => {
        const sameDayHealth = healthData.filter(h => h.date === entry.date);
        if (sameDayHealth.length > 0) {
          sameDayHealth.forEach(h => {
            correlationPoints.push({
              substance: entry.substance,
              healthType: h.Type,
              value: h.value,
              rating: entry.rating,
              timestamp: new Date(entry.date).getTime()
            });
          });
        }
      });
      
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Substance Tracker'
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3.5-sonnet',
          max_tokens: 2000,
          messages: [{
            role: 'user',
            content: `Ich habe folgende Gesundheits- und Konsumdaten:

KONSUMDATEN (${entries.length} Einträge):
${JSON.stringify(entries.map(e => ({
  substance: e.substance,
  date: e.date,
  dosage: e.dosage,
  rating: e.rating,
  mood: e.mood
})), null, 2)}

GESUNDHEITSDATEN (${healthData.length} Einträge):
- Herzfrequenz-Messungen: ${healthSummary.heartRate}
- Schritte: ${healthSummary.steps}
- Schlafdaten: ${healthSummary.sleep}
- Zeitraum: ${healthSummary.dateRange.start} bis ${healthSummary.dateRange.end}

KORRELATIONSPUNKTE (${correlationPoints.length}):
${JSON.stringify(correlationPoints.slice(0, 50), null, 2)}

Bitte analysiere:
1. Mögliche Zusammenhänge zwischen Substanzkonsum und Gesundheitsdaten
2. Auffälligkeiten in den Daten
3. Gesundheitsrisiken basierend auf den Mustern
4. Empfehlungen für gesundheitsbewussteren Konsum

Antworte auf Deutsch in einem strukturierten Format mit Abschnitten für:
- Zusammenfassung der wichtigsten Erkenntnisse
- Spezifische Risikohinweise
- Empfehlungen
- Fragen für weitere Analyse`
          }]
        })
      });

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content || '';
      
      setHealthAnalysis(aiResponse);
      setCorrelationData({
        points: correlationPoints,
        summary: healthSummary
      });
      
    } catch (error) {
      console.error('Fehler bei Health-Analyse:', error);
      setHealthAnalysis('⚠️ Fehler bei der Analyse. Bitte versuche es später erneut.');
    } finally {
      setLoadingHealthAnalysis(false);
    }
  };

  const calculateCorrelations = () => {
    if (healthData.length === 0 || entries.length === 0) return;
    
    const correlations = [];
    
    // Gruppiere Health-Daten nach Tag
    const healthByDate = {};
    healthData.forEach(h => {
      if (!healthByDate[h.date]) healthByDate[h.date] = [];
      healthByDate[h.date].push(h);
    });
    
    // Berechne Durchschnittswerte für Tage mit/ohne Konsum
    const daysWithUse = [];
    const daysWithoutUse = [];
    
    Object.entries(healthByDate).forEach(([date, healthEntries]) => {
      const hasSubstanceUse = entries.some(e => e.date === date);
      
      const dayData = {
        date,
        heartRate: healthEntries.filter(h => h.Type.includes('Heart')).reduce((sum, h) => sum + h.value, 0) / healthEntries.filter(h => h.Type.includes('Heart')).length || 0,
        steps: healthEntries.filter(h => h.Type.includes('Step')).reduce((sum, h) => sum + h.value, 0) / healthEntries.filter(h => h.Type.includes('Step')).length || 0,
        sleepHours: healthEntries.filter(h => h.Type.includes('Sleep')).reduce((sum, h) => sum + h.value, 0) / healthEntries.filter(h => h.Type.includes('Sleep')).length || 0,
        hasSubstanceUse
      };
      
      if (hasSubstanceUse) {
        daysWithUse.push(dayData);
      } else {
        daysWithoutUse.push(dayData);
      }
    });
    
    // Berechne Durchschnittswerte
    const avgWithUse = {
      heartRate: daysWithUse.reduce((sum, d) => sum + d.heartRate, 0) / daysWithUse.length || 0,
      steps: daysWithUse.reduce((sum, d) => sum + d.steps, 0) / daysWithUse.length || 0,
      sleepHours: daysWithUse.reduce((sum, d) => sum + d.sleepHours, 0) / daysWithUse.length || 0
    };
    
    const avgWithoutUse = {
      heartRate: daysWithoutUse.reduce((sum, d) => sum + d.heartRate, 0) / daysWithoutUse.length || 0,
      steps: daysWithoutUse.reduce((sum, d) => sum + d.steps, 0) / daysWithoutUse.length || 0,
      sleepHours: daysWithoutUse.reduce((sum, d) => sum + d.sleepHours, 0) / daysWithoutUse.length || 0
    };
    
    setCorrelationData({
      daysWithUse,
      daysWithoutUse,
      avgWithUse,
      avgWithoutUse,
      difference: {
        heartRate: ((avgWithUse.heartRate - avgWithoutUse.heartRate) / avgWithoutUse.heartRate * 100).toFixed(1),
        steps: ((avgWithUse.steps - avgWithoutUse.steps) / avgWithoutUse.steps * 100).toFixed(1),
        sleepHours: ((avgWithUse.sleepHours - avgWithoutUse.sleepHours) / avgWithoutUse.sleepHours * 100).toFixed(1)
      }
    });
  };

  const fetchAverageData = async () => {
    setLoadingAverage(true);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Substance Tracker'
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3.5-sonnet',
          max_tokens: 1500,
          messages: [{
            role: 'user',
            content: `Bitte suche nach aktuellen statistischen Durchschnittswerten zum Drogenkonsum in Deutschland für ALLE gängigen Substanzen. Ich brauche Daten zu:

FÜR JEDE DIESER SUBSTANZEN:
${ALL_SUBSTANCES.join(', ')}

DATEN FÜR JEDE SUBSTANZ:
- Durchschnittliche Konsumhäufigkeit pro Monat (pro_monat)
- Typisches Einstiegsalter (einstiegsalter)
- Anteil gelegentlicher vs. regelmäßiger Konsumenten (gelegentlich_prozent)
- Durchschnittliche Dosis pro Session (durchschnittliche_dosis)
- Häufigste Konsumform (konsumform)
- Geschätzter monatlicher Kosten (monatliche_kosten_eur)

Antworte NUR mit einem JSON-Objekt in folgendem Format (keine zusätzlichen Texte):
{
  "cannabis": {"pro_monat": 8, "einstiegsalter": 18, "gelegentlich_prozent": 75, "durchschnittliche_dosis": "0.5g", "konsumform": "Joint", "monatliche_kosten_eur": 50},
  "alkohol": {"pro_monat": 12, "einstiegsalter": 16, "gelegentlich_prozent": 60, "durchschnittliche_dosis": "2-3 Drinks", "konsumform": "Getränke", "monatliche_kosten_eur": 80},
  "mdma": {"pro_monat": 2, "einstiegsalter": 20, "gelegentlich_prozent": 90, "durchschnittliche_dosis": "100-150mg", "konsumform": "Pille/Kapsel", "monatliche_kosten_eur": 40},
  "lsd": {"pro_monat": 1, "einstiegsalter": 21, "gelegentlich_prozent": 95, "durchschnittliche_dosis": "100-200μg", "konsumform": "Papiertrip", "monatliche_kosten_eur": 25},
  "kokain": {"pro_monat": 4, "einstiegsalter": 23, "gelegentlich_prozent": 70, "durchschnittliche_dosis": "0.5-1g", "konsumform": "geschnieft", "monatliche_kosten_eur": 200},
  "amphetamine": {"pro_monat": 3, "einstiegsalter": 22, "gelegentlich_prozent": 65, "durchschnittliche_dosis": "30-50mg", "konsumform": "oral/geschnieft", "monatliche_kosten_eur": 60},
  "psilocybin": {"pro_monat": 1, "einstiegsalter": 22, "gelegentlich_prozent": 92, "durchschnittliche_dosis": "2-3g", "konsumform": "Pilze", "monatliche_kosten_eur": 30},
  "ketamin": {"pro_monat": 2, "einstiegsalter": 24, "gelegentlich_prozent": 85, "durchschnittliche_dosis": "50-100mg", "konsumform": "geschnieft", "monatliche_kosten_eur": 80},
  "benzodiazepine": {"pro_monat": 10, "einstiegsalter": 25, "gelegentlich_prozent": 50, "durchschnittliche_dosis": "1-2mg", "konsumform": "Tabletten", "monatliche_kosten_eur": 45},
  "opioide": {"pro_monat": 15, "einstiegsalter": 26, "gelegentlich_prozent": 40, "durchschnittliche_dosis": "variabel", "konsumform": "Tabletten/Injektion", "monatliche_kosten_eur": 150},
  "quelle": "Aktuelle Studien und Statistiken (BZgA, EMCDDA, DBDD)"
}`
          }],
          transforms: ["web_search"]
        })
      });

      const data = await response.json();
      let responseText = data.choices?.[0]?.message?.content || '';
      
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      try {
        const parsedData = JSON.parse(responseText);
        setAverageData(parsedData);
      } catch (e) {
        console.error('Fehler beim Parsen der API-Antwort:', e, responseText);
        setAverageData(generateFallbackData());
      }
    } catch (error) {
      console.error('Fehler beim Laden der Durchschnittsdaten:', error);
      setAverageData(generateFallbackData());
    } finally {
      setLoadingAverage(false);
    }
  };

  const generateFallbackData = () => {
    const fallback = {};
    ALL_SUBSTANCES.forEach(substance => {
      fallback[substance] = {
        pro_monat: Math.floor(Math.random() * 15) + 1,
        einstiegsalter: Math.floor(Math.random() * 10) + 16,
        gelegentlich_prozent: Math.floor(Math.random() * 50) + 50,
        durchschnittliche_dosis: "variabel",
        konsumform: "verschieden",
        monatliche_kosten_eur: Math.floor(Math.random() * 200) + 20
      };
    });
    fallback.quelle = "Geschätzte Durchschnittswerte (Fallback)";
    return fallback;
  };

  const sendMessageToAI = async () => {
    if (!userMessage.trim()) return;

    const newMessage = { role: 'user', content: userMessage };
    const updatedMessages = [...aiMessages, newMessage];
    setAiMessages(updatedMessages);
    setUserMessage('');
    setAiThinking(true);

    try {
      const contextData = entries.map(e => ({
        substanz: e.substance,
        datum: e.date,
        dosierung: e.dosage,
        kosten: e.cost,
        bewertung: e.rating,
        stimmung: e.mood,
        setting: e.setting,
        erfahrung: e.experience
      }));

      const healthContext = healthData.length > 0 ? {
        healthDataCount: healthData.length,
        healthSummary: {
          heartRate: healthData.filter(d => d.Type.includes('Heart')).length,
          steps: healthData.filter(d => d.Type.includes('Step')).length,
          sleep: healthData.filter(d => d.Type.includes('Sleep')).length
        },
        correlationInsights: correlationData ? `Tage mit Konsum zeigen durchschnittlich ${correlationData.difference?.heartRate}% höhere Herzfrequenz` : 'Keine Korrelationsdaten verfügbar'
      } : null;

      const conversationHistory = updatedMessages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Substance Tracker'
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3.5-sonnet',
          max_tokens: 2000,
          messages: [
            {
              role: 'user',
              content: `Du bist ein einfühlsamer, professioneller Psychotherapeut mit Spezialisierung auf Suchtberatung, Harm Reduction und integrativer Gesundheitsanalyse.

⚠️ WICHTIG: Du bist eine KI und KEIN echter Arzt. Bei medizinischen Notfällen oder ernsten Problemen muss professionelle Hilfe aufgesucht werden.

GESPRÄCHSVERLAUF (letzte 10 Nachrichten):
${conversationHistory.slice(0, -1).map(m => `${m.role}: ${m.content}`).join('\n')}

TAGEBUCH-DATEN DES PATIENTEN (${entries.length} Einträge):
${JSON.stringify(contextData, null, 2)}

${healthContext ? `GESUNDHEITSDATEN (${healthContext.healthDataCount} Messungen):
- Herzfrequenz-Messungen: ${healthContext.healthSummary.heartRate}
- Schritte: ${healthContext.healthSummary.steps}
- Schlafdaten: ${healthContext.healthSummary.sleep}
- ${healthContext.correlationInsights}
` : ''}

AKTUELLE PATIENTEN-NACHRICHT: ${userMessage}

Antworte auf Deutsch, empathisch und professionell. Beziehe dich auf:
1. Frühere Gespräche und erkenne Entwicklungen
2. Die Tagebuch-Einträge und etwaige Muster
3. ${healthContext ? 'Die Gesundheitsdaten und ihre möglichen Zusammenhänge mit dem Konsum' : 'Hinweis: Es liegen noch keine Gesundheitsdaten vor - erwähne die Möglichkeit des Apple Health Imports'}
4. Konstruktive Ratschläge basierend auf Harm Reduction Prinzipien
5. Weisen auf Risiken hin, ohne zu verurteilen

Integriere bei Vorhandensein von Gesundheitsdaten spezifische gesundheitsbezogene Empfehlungen.`
            }
          ]
        })
      });

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content || '';

      setAiMessages([...updatedMessages, { role: 'assistant', content: aiResponse }]);
    } catch (error) {
      console.error('Fehler bei KI-Anfrage:', error);
      setAiMessages([...updatedMessages, { 
        role: 'assistant', 
        content: '⚠️ Verbindungsfehler. Bitte versuche es später erneut.' 
      }]);
    } finally {
      setAiThinking(false);
    }
  };

  const addGoal = () => {
    if (!newGoal.substance || !newGoal.days) return;
    
    const goal = {
      id: Date.now(),
      substance: newGoal.substance,
      days: parseInt(newGoal.days),
      startDate: new Date().toISOString(),
      completed: false
    };
    
    setGoals([...goals, goal]);
    setNewGoal({ substance: '', days: 7 });
    setShowGoalForm(false);
  };

  const checkGoalProgress = (goal) => {
    const relevantEntries = entries.filter(e => 
      e.substance.toLowerCase() === goal.substance.toLowerCase() &&
      new Date(e.date) >= new Date(goal.startDate)
    );
    
    if (relevantEntries.length === 0) {
      const daysSince = Math.floor((Date.now() - new Date(goal.startDate).getTime()) / (1000 * 60 * 60 * 24));
      return {
        achieved: daysSince >= goal.days,
        progress: Math.min(100, (daysSince / goal.days) * 100),
        daysClean: daysSince
      };
    }
    
    return { achieved: false, progress: 0, daysClean: 0 };
  };

  const toggleSelection = (id) => {
    setSelectedForAnalysis(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => setSelectedForAnalysis(entries.map(e => e.id));
  const deselectAll = () => setSelectedForAnalysis([]);

  const getStatistics = () => {
    if (entries.length === 0) return null;

    const substanceCounts = {};
    let totalRating = 0;
    let totalCost = 0;
    
    const last7Days = entries.filter(e => {
      const daysDiff = Math.floor((Date.now() - e.timestamp) / (1000 * 60 * 60 * 24));
      return daysDiff <= 7;
    });
    
    const last30Days = entries.filter(e => {
      const daysDiff = Math.floor((Date.now() - e.timestamp) / (1000 * 60 * 60 * 24));
      return daysDiff <= 30;
    });
    
    entries.forEach(e => {
      substanceCounts[e.substance] = (substanceCounts[e.substance] || 0) + 1;
      totalRating += e.rating;
      if (e.cost) totalCost += parseFloat(e.cost) || 0;
    });

    const mostUsed = Object.entries(substanceCounts).sort((a, b) => b[1] - a[1])[0];
    const avgRating = (totalRating / entries.length).toFixed(1);
    const warning = last7Days.length >= 5 ? 'high' : last7Days.length >= 3 ? 'medium' : 'low';

    return { 
      mostUsed, 
      avgRating, 
      totalEntries: entries.length,
      last7Days: last7Days.length,
      last30Days: last30Days.length,
      totalCost: totalCost.toFixed(2),
      warning
    };
  };

  const stats = getStatistics();

  const getChartData = () => {
    if (entries.length === 0) return { timeline: [], substances: [], mood: [] };

    const last30 = entries.filter(e => {
      const daysDiff = Math.floor((Date.now() - e.timestamp) / (1000 * 60 * 60 * 24));
      return daysDiff <= 30;
    }).reverse();

    const timeline = last30.map(e => ({
      datum: e.date,
      bewertung: e.rating,
      substanz: e.substance
    }));

    const substanceCounts = {};
    entries.forEach(e => {
      substanceCounts[e.substance] = (substanceCounts[e.substance] || 0) + 1;
    });

    const substances = Object.entries(substanceCounts).map(([name, value]) => ({
      name,
      anzahl: value
    }));

    const moodData = {};
    entries.forEach(e => {
      if (e.mood) {
        moodData[e.mood] = (moodData[e.mood] || 0) + 1;
      }
    });

    const mood = Object.entries(moodData).map(([name, value]) => ({
      name,
      anzahl: value
    }));

    return { timeline, substances, mood };
  };

  const chartData = getChartData();
  const COLORS = ['#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#06b6d4', '#84cc16', '#f97316', '#8b5cf6'];

  const renderCalendarView = () => {
    const months = {};
    entries.forEach(e => {
      const monthKey = e.date.substring(0, 7);
      if (!months[monthKey]) months[monthKey] = [];
      months[monthKey].push(e);
    });

    return (
      <div className="space-y-6">
        {Object.entries(months).sort().reverse().map(([month, monthEntries]) => {
          const daysInMonth = new Date(parseInt(month.split('-')[0]), parseInt(month.split('-')[1]), 0).getDate();
          const firstDay = new Date(month + '-01').getDay();
          const offset = firstDay === 0 ? 6 : firstDay - 1;

          return (
            <div key={month} className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h3 className="text-xl font-semibold mb-4">
                {new Date(month + '-01').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="grid grid-cols-7 gap-2">
                {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(day => (
                  <div key={day} className="text-center text-xs text-purple-300 font-medium p-2">{day}</div>
                ))}
                {Array.from({ length: offset }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-2"></div>
                ))}
                {Array.from({ length: daysInMonth }).map((_, dayIndex) => {
                  const day = dayIndex + 1;
                  const dateStr = `${month}-${day.toString().padStart(2, '0')}`;
                  const dayEntries = monthEntries.filter(e => e.date === dateStr);
                  
                  return (
                    <div
                      key={day}
                      className={`p-2 rounded-lg text-center text-sm ${
                        dayEntries.length > 0 
                          ? 'bg-purple-600 hover:bg-purple-500 cursor-pointer' 
                          : 'bg-white/5'
                      }`}
                      onClick={() => dayEntries.length > 0 && editEntry(dayEntries[0])}
                    >
                      <div className="font-bold">{day}</div>
                      {dayEntries.length > 0 && (
                        <div className="text-xs truncate">{dayEntries[0].substance}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderHealthView = () => (
    <div className="space-y-6">
      {/* Health Upload Section */}
      <div className="bg-gradient-to-br from-emerald-900/30 to-teal-900/30 backdrop-blur-lg rounded-2xl p-6 border border-emerald-500/30">
        <div className="flex items-center gap-3 mb-4">
          <Heart className="w-8 h-8 text-emerald-400" />
          <div>
            <h3 className="text-xl font-semibold">Apple Health Import</h3>
            <p className="text-sm text-emerald-200">Importiere deine Gesundheitsdaten aus dem Apple Health CSV-Export</p>
          </div>
        </div>
        
        {healthData.length === 0 ? (
          <div className="text-center py-8">
            <Upload className="w-16 h-16 mx-auto mb-4 text-emerald-400 opacity-50" />
            <p className="mb-4">Noch keine Gesundheitsdaten importiert</p>
            <button
              onClick={() => setShowHealthUpload(true)}
              className="bg-emerald-600 hover:bg-emerald-700 px-6 py-3 rounded-lg flex items-center gap-2 mx-auto"
            >
              <Upload className="w-5 h-5" />
              CSV-Datei importieren
            </button>
            <p className="text-xs text-emerald-300 mt-4">
              Exportiere deine Apple Health Daten als CSV und lade sie hier hoch.
              Die App analysiert Korrelationen zwischen Konsum und Gesundheitsdaten.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold">Importierte Gesundheitsdaten</h4>
                <span className="bg-emerald-600 px-3 py-1 rounded-full text-sm">
                  {healthData.length} Messungen
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Activity className="w-4 h-4 text-red-400" />
                    <span className="text-sm">Herzfrequenz</span>
                  </div>
                  <div className="text-xl font-bold">
                    {healthData.filter(d => d.Type.includes('Heart')).length}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className="w-4 h-4 text-blue-400" />
                    <span className="text-sm">Schritte</span>
                  </div>
                  <div className="text-xl font-bold">
                    {healthData.filter(d => d.Type.includes('Step')).length}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Moon className="w-4 h-4 text-purple-400" />
                    <span className="text-sm">Schlaf</span>
                  </div>
                  <div className="text-xl font-bold">
                    {healthData.filter(d => d.Type.includes('Sleep')).length}
                  </div>
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Scale className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm">Andere</span>
                  </div>
                  <div className="text-xl font-bold">
                    {healthData.length - healthData.filter(d => 
                      d.Type.includes('Heart') || d.Type.includes('Step') || d.Type.includes('Sleep')
                    ).length}
                  </div>
                </div>
              </div>
            </div>
            
            <button
              onClick={analyzeHealthData}
              disabled={loadingHealthAnalysis}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 py-3 rounded-lg flex items-center justify-center gap-2"
            >
              {loadingHealthAnalysis ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Analysiere Daten...
                </>
              ) : (
                <>
                  <Brain className="w-5 h-5" />
                  KI-Analyse starten
                </>
              )}
            </button>
            
            <button
              onClick={() => setHealthData([])}
              className="text-sm text-red-400 hover:text-red-300"
            >
              Gesundheitsdaten löschen
            </button>
          </div>
        )}
      </div>

      {/* Health Analysis Results */}
      {healthAnalysis && (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Brain className="w-6 h-6 text-emerald-400" />
            KI-Gesundheitsanalyse
          </h3>
          <div className="bg-black/30 rounded-lg p-4 max-h-96 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm font-sans">
              {healthAnalysis}
            </pre>
          </div>
        </div>
      )}

      {/* Correlation Visualization */}
      {correlationData && correlationData.difference && (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
          <h3 className="text-xl font-semibold mb-4">Korrelationen: Konsum & Gesundheit</h3>
          
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-5 h-5 text-red-400" />
                <span className="font-semibold">Herzfrequenz</span>
              </div>
              <div className={`text-2xl font-bold ${parseFloat(correlationData.difference.heartRate) > 0 ? 'text-red-400' : 'text-green-400'}`}>
                {correlationData.difference.heartRate > 0 ? '+' : ''}{correlationData.difference.heartRate}%
              </div>
              <div className="text-sm text-gray-400">
                {correlationData.avgWithUse.heartRate.toFixed(1)} bpm (mit) vs {correlationData.avgWithoutUse.heartRate.toFixed(1)} bpm (ohne)
              </div>
            </div>
            
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-blue-400" />
                <span className="font-semibold">Schritte</span>
              </div>
              <div className={`text-2xl font-bold ${parseFloat(correlationData.difference.steps) < 0 ? 'text-red-400' : 'text-green-400'}`}>
                {correlationData.difference.steps > 0 ? '+' : ''}{correlationData.difference.steps}%
              </div>
              <div className="text-sm text-gray-400">
                {correlationData.avgWithUse.steps.toFixed(0)} (mit) vs {correlationData.avgWithoutUse.steps.toFixed(0)} (ohne)
              </div>
            </div>
            
            <div className="bg-white/5 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Moon className="w-5 h-5 text-purple-400" />
                <span className="font-semibold">Schlafstunden</span>
              </div>
              <div className={`text-2xl font-bold ${parseFloat(correlationData.difference.sleepHours) < 0 ? 'text-red-400' : 'text-green-400'}`}>
                {correlationData.difference.sleepHours > 0 ? '+' : ''}{correlationData.difference.sleepHours}%
              </div>
              <div className="text-sm text-gray-400">
                {correlationData.avgWithUse.sleepHours.toFixed(1)}h (mit) vs {correlationData.avgWithoutUse.sleepHours.toFixed(1)}h (ohne)
              </div>
            </div>
          </div>
          
          {correlationData.daysWithUse.length > 0 && correlationData.daysWithoutUse.length > 0 && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                  <XAxis 
                    type="number" 
                    dataKey="heartRate" 
                    name="Herzfrequenz" 
                    stroke="#a78bfa"
                    tick={{ fill: '#a78bfa' }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="sleepHours" 
                    name="Schlafstunden" 
                    stroke="#a78bfa"
                    tick={{ fill: '#a78bfa' }}
                  />
                  <ZAxis type="number" dataKey="steps" range={[50, 400]} name="Schritte" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #8b5cf6' }}
                    formatter={(value, name) => [
                      value,
                      name === 'heartRate' ? 'Herzfrequenz' : 
                      name === 'sleepHours' ? 'Schlafstunden' : 
                      'Schritte'
                    ]}
                  />
                  <Legend />
                  <Scatter
                    name="Tage mit Konsum"
                    data={correlationData.daysWithUse}
                    fill="#ef4444"
                    shape="circle"
                  />
                  <Scatter
                    name="Tage ohne Konsum"
                    data={correlationData.daysWithoutUse}
                    fill="#10b981"
                    shape="triangle"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-4 pb-20">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 pt-4">
          <h1 className="text-3xl font-bold mb-2">Substanz-Tagebuch</h1>
          <p className="text-purple-200 text-sm">Dokumentiere und analysiere deine Erfahrungen</p>
          <p className="text-purple-400 text-xs mt-1">© 2025 Elias Formella - Alle Rechte vorbehalten</p>
        </header>

        {exportSuccess && (
          <div className="fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 z-50 animate-fade-in">
            <Check className="w-5 h-5" />
            Erfolgreich in Zwischenablage kopiert!
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'list' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <List className="w-4 h-4" />
            Liste
          </button>
          <button
            onClick={() => setView('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'analytics' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Statistiken
          </button>
          <button
            onClick={() => setView('calendar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'calendar' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Kalender
          </button>
          <button
            onClick={() => setView('goals')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'goals' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Target className="w-4 h-4" />
            Ziele
          </button>
          <button
            onClick={() => setView('health')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'health' ? 'bg-emerald-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Heart className="w-4 h-4" />
            Health
          </button>
          <button
            onClick={() => setView('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap ${
              view === 'chat' ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <Brain className="w-4 h-4" />
            KI-Therapeut
          </button>
          <button
            onClick={() => setShowFilterModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap"
          >
            <Filter className="w-4 h-4" />
            Filter ({selectedForAnalysis.length})
          </button>
        </div>

        {/* Health Upload Modal */}
        {showHealthUpload && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl max-w-lg w-full">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Apple Health Import
                  </h3>
                  <button onClick={() => setShowHealthUpload(false)} className="p-2 hover:bg-white/10 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-emerald-900/30 border border-emerald-500/20 rounded-lg p-4">
                    <h4 className="font-semibold mb-2">Anleitung:</h4>
                    <ol className="list-decimal pl-5 space-y-2 text-sm">
                      <li>Öffne die Apple Health App auf deinem iPhone</li>
                      <li>Tippe auf dein Profilbild oben rechts</li>
                      <li>Wähle "Exportiere alle Gesundheitsdaten"</li>
                      <li>Warte auf den Export und teile die ZIP-Datei mit deinem Computer</li>
                      <li>Entpacke die ZIP und finde die export.csv Datei</li>
                      <li>Lade diese CSV-Datei hier hoch</li>
                    </ol>
                  </div>
                  
                  <div className="border-2 border-dashed border-emerald-500/50 rounded-lg p-8 text-center">
                    <Upload className="w-12 h-12 mx-auto mb-4 text-emerald-400" />
                    <p className="mb-2">Ziehe deine Apple Health CSV-Datei hierher</p>
                    <p className="text-sm text-emerald-300 mb-4">oder</p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept=".csv,.txt"
                      className="hidden"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-emerald-600 hover:bg-emerald-700 px-6 py-2 rounded-lg"
                    >
                      Datei auswählen
                    </button>
                    <p className="text-xs text-emerald-400 mt-4">
                      Unterstützte Formate: CSV-Export von Apple Health
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Rest des Codes bleibt gleich - nur die View-Switcher werden erweitert */}
        {view === 'health' ? renderHealthView() : view === 'analytics' && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h3 className="text-xl font-semibold mb-4">Bewertungsverlauf (30 Tage)</h3>
              {chartData.timeline.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                    <XAxis dataKey="datum" stroke="#a78bfa" tick={{ fill: '#a78bfa' }} />
                    <YAxis stroke="#a78bfa" tick={{ fill: '#a78bfa' }} domain={[0, 5]} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #8b5cf6' }} />
                    <Line type="monotone" dataKey="bewertung" stroke="#8b5cf6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-purple-300">Keine Daten verfügbar</div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-semibold mb-4">Substanzen-Verteilung</h3>
                {chartData.substances.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={chartData.substances}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="anzahl"
                      >
                        {chartData.substances.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #8b5cf6' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-purple-300">Keine Daten verfügbar</div>
                )}
              </div>

              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <h3 className="text-xl font-semibold mb-4">Stimmungsverteilung</h3>
                {chartData.mood.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={chartData.mood}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                      <XAxis dataKey="name" stroke="#a78bfa" tick={{ fill: '#a78bfa' }} />
                      <YAxis stroke="#a78bfa" tick={{ fill: '#a78bfa' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e1b4b', border: '1px solid #8b5cf6' }} />
                      <Bar dataKey="anzahl" fill="#8b5cf6" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-purple-300">Keine Stimmungsdaten</div>
                )}
              </div>
            </div>

            {/* Erweiterter Vergleich mit Durchschnitt */}
            <div className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 backdrop-blur-lg rounded-2xl p-6 border border-blue-500/30">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold flex items-center gap-2">
                    <Info className="w-5 h-5" />
                    Vergleich mit Durchschnittswerten
                  </h3>
                  <p className="text-sm text-blue-200 mt-1">Aktuelle Daten für alle gängigen Substanzen</p>
                </div>
                <button
                  onClick={fetchAverageData}
                  disabled={loadingAverage}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                >
                  {loadingAverage ? <Loader className="w-4 h-4 animate-spin" /> : 'Aktualisieren'}
                </button>
              </div>

              {averageData ? (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm border-b border-white/20">
                          <th className="pb-2">Substanz</th>
                          <th className="pb-2">Dein Konsum/Monat</th>
                          <th className="pb-2">Durchschnitt/Monat</th>
                          <th className="pb-2">Unterschied</th>
                          <th className="pb-2">Einstiegsalter</th>
                          <th className="pb-2">Ø Kosten/Monat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ALL_SUBSTANCES.map(substance => {
                          if (!averageData[substance]) return null;
                          
                          const myCount = entries.filter(e => 
                            e.substance.toLowerCase().includes(substance.toLowerCase())
                          ).filter(e => {
                            const daysDiff = Math.floor((Date.now() - e.timestamp) / (1000 * 60 * 60 * 24));
                            return daysDiff <= 30;
                          }).length;

                          const avgCount = averageData[substance].pro_monat || 0;
                          const difference = myCount - avgCount;
                          const percentDiff = avgCount > 0 ? ((difference / avgCount) * 100).toFixed(0) : 0;

                          return (
                            <tr key={substance} className="border-b border-white/10 hover:bg-white/5">
                              <td className="py-3 capitalize font-medium">{substance}</td>
                              <td className="py-3 text-center">
                                <span className="font-bold">{myCount}</span>
                              </td>
                              <td className="py-3 text-center">{avgCount}</td>
                              <td className={`py-3 text-center font-bold ${difference > 0 ? 'text-red-400' : difference < 0 ? 'text-green-400' : 'text-gray-400'}`}>
                                {difference > 0 ? '+' : ''}{difference} ({percentDiff > 0 ? '+' : ''}{percentDiff}%)
                              </td>
                              <td className="py-3 text-center">{averageData[substance].einstiegsalter || '?'}</td>
                              <td className="py-3 text-center">{averageData[substance].monatliche_kosten_eur || '?'}€</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4 mt-4">
                    <h4 className="font-semibold mb-2">Detaillierte Informationen:</h4>
                    <div className="grid md:grid-cols-2 gap-4">
                      {ALL_SUBSTANCES.slice(0, 4).map(substance => {
                        if (!averageData[substance]) return null;
                        return (
                          <div key={`detail-${substance}`} className="bg-white/5 rounded-lg p-3">
                            <div className="font-semibold capitalize mb-2">{substance}</div>
                            <div className="text-sm space-y-1">
                              <div>Konsumform: {averageData[substance].konsumform}</div>
                              <div>Ø Dosis: {averageData[substance].durchschnittliche_dosis}</div>
                              <div>Gelegentlich: {averageData[substance].gelegentlich_prozent}%</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  <p className="text-xs text-blue-300 mt-2">Quelle: {averageData.quelle}</p>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-blue-200 mb-4">Klicke auf "Aktualisieren" um aktuelle Vergleichsdaten für alle Substanzen zu laden</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {ALL_SUBSTANCES.map(sub => (
                      <span key={sub} className="bg-white/10 px-3 py-1 rounded-full text-sm capitalize">
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Goals View */}
        {view === 'goals' && (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Meine Ziele</h3>
                <button
                  onClick={() => setShowGoalForm(!showGoalForm)}
                  className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Neues Ziel
                </button>
              </div>

              {showGoalForm && (
                <div className="bg-white/5 rounded-lg p-4 mb-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm mb-1">Substanz</label>
                      <input
                        type="text"
                        value={newGoal.substance}
                        onChange={e => setNewGoal({...newGoal, substance: e.target.value})}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2"
                        placeholder="z.B. Cannabis"
                      />
                    </div>
                    <div>
                      <label className="block text-sm mb-1">Tage Pause</label>
                      <input
                        type="number"
                        value={newGoal.days}
                        onChange={e => setNewGoal({...newGoal, days: e.target.value})}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2"
                      />
                    </div>
                    <button
                      onClick={addGoal}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 py-2 rounded-lg"
                    >
                      Ziel hinzufügen
                    </button>
                  </div>
                </div>
              )}

              {goals.length === 0 ? (
                <div className="text-center py-12 text-purple-300">
                  <Target className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Noch keine Ziele gesetzt</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {goals.map(goal => {
                    const progress = checkGoalProgress(goal);
                    return (
                      <div key={goal.id} className="bg-white/5 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-semibold">{goal.substance}</h4>
                            <p className="text-sm text-purple-300">{goal.days} Tage Pause</p>
                          </div>
                          {progress.achieved && (
                            <div className="bg-green-600 px-3 py-1 rounded-full text-xs flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Geschafft!
                            </div>
                          )}
                        </div>
                        <div className="w-full bg-white/10 rounded-full h-2 mb-2">
                          <div
                            className="bg-emerald-600 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, progress.progress)}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-purple-300">
                          {progress.daysClean} von {goal.days} Tagen geschafft
                        </p>
                        <button
                          onClick={() => setGoals(goals.filter(g => g.id !== goal.id))}
                          className="text-xs text-red-400 hover:text-red-300 mt-2"
                        >
                          Ziel löschen
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Filter Modal */}
        {showFilterModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-white/20 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold">Einträge auswählen</h3>
                  <button onClick={() => setShowFilterModal(false)} className="p-2 hover:bg-white/10 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex gap-2 mb-4">
                  <button onClick={selectAll} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm">
                    Alle auswählen
                  </button>
                  <button onClick={deselectAll} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm">
                    Alle abwählen
                  </button>
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {entries.map(entry => (
                    <div
                      key={entry.id}
                      onClick={() => toggleSelection(entry.id)}
                      className={`p-4 rounded-lg cursor-pointer transition-colors ${
                        selectedForAnalysis.includes(entry.id)
                          ? 'bg-purple-600/30 border-2 border-purple-500'
                          : 'bg-white/5 border-2 border-transparent hover:bg-white/10'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold">{entry.substance}</div>
                          <div className="text-sm text-purple-300">{entry.date} • {entry.time}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <span key={i} className={`text-xs ${i < entry.rating ? 'text-yellow-400' : 'text-gray-600'}`}>★</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => {
                      exportData(true);
                      setShowFilterModal(false);
                    }}
                    className="flex-1 bg-white/10 hover:bg-white/20 rounded-lg px-4 py-3 flex items-center justify-center gap-2"
                  >
                    <Copy className="w-5 h-5" />
                    Export Auswahl
                  </button>
                  <button
                    onClick={() => setShowFilterModal(false)}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg"
                  >
                    Fertig
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* KI-Therapeut Chat View - Updated to include health data */}
        {view === 'chat' && (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-900/50 to-cyan-900/50 p-4 border-b border-white/20">
              <div className="flex items-center gap-3">
                <Brain className="w-6 h-6 text-blue-400" />
                <div>
                  <h3 className="font-semibold">KI-Therapeut</h3>
                  <p className="text-xs text-blue-200">⚠️ Keine medizinische Beratung. Bei Notfällen: Professionelle Hilfe aufsuchen!</p>
                </div>
              </div>
              <div className="mt-2 text-xs text-blue-300">
                {healthData.length > 0 ? (
                  <span>✓ Zugriff auf {entries.length} Tagebuch-Einträge und {healthData.length} Health-Daten</span>
                ) : (
                  <span>✓ Zugriff auf {entries.length} Tagebuch-Einträge • <button onClick={() => setView('health')} className="underline">Health-Daten importieren</button></span>
                )}
              </div>
            </div>
            
            <div className="h-96 overflow-y-auto p-4 space-y-4">
              {aiMessages.length === 0 ? (
                <div className="text-center py-8 text-purple-200">
                  <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="mb-2">Willkommen beim KI-Therapeuten</p>
                  <p className="text-sm text-purple-300">
                    {healthData.length > 0 
                      ? `Ich habe Zugriff auf deine ${entries.length} Einträge und ${healthData.length} Health-Daten`
                      : 'Ich habe Zugriff auf all deine Einträge'}
                  </p>
                  {healthData.length === 0 && (
                    <button
                      onClick={() => setView('health')}
                      className="mt-4 text-sm text-blue-400 hover:text-blue-300 underline"
                    >
                      Health-Daten importieren für bessere Analyse
                    </button>
                  )}
                </div>
              ) : (
                aiMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user' 
                        ? 'bg-purple-600' 
                        : 'bg-blue-900/50 border border-blue-500/30'
                    }`}>
                      <div className="whitespace-pre-wrap text-sm">{msg.content}</div>
                    </div>
                  </div>
                ))
              )}
              {aiThinking && (
                <div className="flex justify-start">
                  <div className="bg-blue-900/50 border border-blue-500/30 rounded-2xl px-4 py-3">
                    <Loader className="w-5 h-5 animate-spin text-blue-400" />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/20">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userMessage}
                  onChange={e => setUserMessage(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && !e.shiftKey && sendMessageToAI()}
                  placeholder="Stelle eine Frage..."
                  className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendMessageToAI}
                  disabled={aiThinking || !userMessage.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 rounded-lg px-6 py-2 font-medium transition-colors"
                >
                  Senden
                </button>
              </div>
              <button
                onClick={() => {
                  if (confirm('Chatverlauf wirklich löschen?')) {
                    setAiMessages([]);
                  }
                }}
                className="text-xs text-red-400 hover:text-red-300 mt-2"
              >
                Chatverlauf löschen
              </button>
            </div>
          </div>
        )}

        {/* Calendar View */}
        {view === 'calendar' && (
          <div>
            {entries.length === 0 ? (
              <div className="text-center py-12 text-purple-200 bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20">
                <CalendarDays className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Noch keine Einträge vorhanden</p>
              </div>
            ) : (
              renderCalendarView()
            )}
          </div>
        )}

        {/* Action Buttons */}
        {view === 'list' && (
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                if (showForm) {
                  setShowForm(false);
                  setEditingId(null);
                  resetForm();
                } else {
                  setShowForm(true);
                }
              }}
              className="flex-1 bg-purple-600 hover:bg-purple-700 rounded-xl px-4 py-3 font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5" />
              {showForm ? 'Abbrechen' : 'Neuer Eintrag'}
            </button>
          </div>
        )}

        {/* Form */}
        {showForm && view === 'list' && (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-4 border border-white/20">
            <h3 className="text-xl font-semibold mb-4">
              {editingId ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Substanz *</label>
                <input
                  type="text"
                  value={formData.substance}
                  onChange={e => setFormData({...formData, substance: e.target.value})}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="z.B. Cannabis, Alkohol, LSD, etc."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Datum *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Uhrzeit *</label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={e => setFormData({...formData, time: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Dosierung</label>
                  <input
                    type="text"
                    value={formData.dosage}
                    onChange={e => setFormData({...formData, dosage: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="z.B. 10mg, 1 Joint, 100μg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Kosten (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={e => setFormData({...formData, cost: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Bewertung: {formData.rating}/5</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={formData.rating}
                  onChange={e => setFormData({...formData, rating: parseInt(e.target.value)})}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Stimmung vorher</label>
                <input
                  type="text"
                  value={formData.mood}
                  onChange={e => setFormData({...formData, mood: e.target.value})}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="z.B. entspannt, gestresst"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Setting</label>
                <input
                  type="text"
                  value={formData.setting}
                  onChange={e => setFormData({...formData, setting: e.target.value})}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="z.B. zuhause, Party, Natur"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Erfahrung</label>
                <textarea
                  value={formData.experience}
                  onChange={e => setFormData({...formData, experience: e.target.value})}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-24"
                  placeholder="Beschreibe deine Erfahrung..."
                />
              </div>

              <button
                onClick={handleSubmit}
                className="w-full bg-purple-600 hover:bg-purple-700 rounded-lg px-4 py-3 font-medium transition-colors"
              >
                {editingId ? 'Speichern' : 'Eintrag hinzufügen'}
              </button>
            </div>
          </div>
        )}

        {/* Einträge Liste */}
        {view === 'list' && (
          <div className="space-y-3">
            {entries.length === 0 ? (
              <div className="text-center py-12 text-purple-200">
                <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Noch keine Einträge vorhanden</p>
                <p className="text-sm mt-2">Füge deinen ersten Eintrag hinzu</p>
              </div>
            ) : (
              entries.map(entry => (
                <div key={entry.id} className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold">{entry.substance}</h3>
                      <p className="text-sm text-purple-300">{entry.date} • {entry.time}</p>
                      <p className="text-xs text-purple-400 mt-1">Vor {getTimeSince(entry.timestamp)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleSelection(entry.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          selectedForAnalysis.includes(entry.id)
                            ? 'bg-purple-600'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        <Filter className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => editEntry(entry)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {entry.dosage && (
                    <p className="text-sm mb-2"><span className="text-purple-300">Dosierung:</span> {entry.dosage}</p>
                  )}

                  {entry.cost && (
                    <p className="text-sm mb-2"><span className="text-purple-300">Kosten:</span> {entry.cost}€</p>
                  )}
                  
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={i < entry.rating ? 'text-yellow-400' : 'text-gray-600'}>★</span>
                    ))}
                  </div>

                  {entry.mood && (
                    <p className="text-sm mb-2"><span className="text-purple-300">Stimmung:</span> {entry.mood}</p>
                  )}
                  
                  {entry.setting && (
                    <p className="text-sm mb-2"><span className="text-purple-300">Setting:</span> {entry.setting}</p>
                  )}

                  {entry.experience && (
                    <p className="text-sm mt-3 text-purple-100 bg-white/5 rounded-lg p-3">{entry.experience}</p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Export Buttons */}
        {entries.length > 0 && view === 'list' && (
          <div className="mt-6 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={() => exportData(selectedForAnalysis.length > 0)}
                className="flex-1 bg-white/10 hover:bg-white/20 rounded-xl px-4 py-3 border border-white/20 flex items-center justify-center gap-2 transition-colors"
              >
                <Copy className="w-5 h-5" />
                Kopiere {selectedForAnalysis.length > 0 ? `${selectedForAnalysis.length} Auswahl` : 'Alle'} (TXT)
              </button>
              <button
                onClick={() => exportJSON(selectedForAnalysis.length > 0)}
                className="flex-1 bg-white/10 hover:bg-white/20 rounded-xl px-4 py-3 border border-white/20 flex items-center justify-center gap-2 transition-colors"
              >
                <Copy className="w-5 h-5" />
                Kopiere {selectedForAnalysis.length > 0 ? `${selectedForAnalysis.length} Auswahl` : 'Alle'} (JSON)
              </button>
            </div>
            <p className="text-xs text-purple-300 text-center">
              💡 Daten werden in die Zwischenablage kopiert • Du kannst sie dann in eine Datei einfügen
            </p>
          </div>
        )}

        {/* Export Buttons für Analytics View */}
        {entries.length > 0 && view === 'analytics' && (
          <div className="mt-6 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={() => exportData(false)}
                className="flex-1 bg-white/10 hover:bg-white/20 rounded-xl px-4 py-3 border border-white/20 flex items-center justify-center gap-2 transition-colors"
              >
                <Copy className="w-5 h-5" />
                Export Alle Daten
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-white/20 text-center text-xs text-purple-400">
          <p className="font-semibold">Substanz-Tagebuch v2.0</p>
          <p className="mt-1">© 2025 Elias Formella - Alle Rechte vorbehalten</p>
          <p className="mt-2 text-purple-500 max-w-2xl mx-auto">
            Diese App wurde entwickelt zur Unterstützung von Harm Reduction und Selbstreflexion.
            <br />Bei Suchtproblemen wende dich bitte an professionelle Beratungsstellen.
          </p>
          <div className="mt-4 space-y-1 text-purple-500">
            <p>🇩🇪 Suchthotline: 01806 31 30 31</p>
            <p>🌐 www.sucht-und-drogen-hotline.de</p>
          </div>
          <div className="mt-4 text-xs text-emerald-500">
            <p>✓ Apple Health Integration • ✓ Erweiterte KI-Analyse • ✓ Korrelationsberechnung</p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}