import { useState, useEffect, useRef, useCallback } from 'react';
import { Phone, PhoneOff, User, MessageSquare, Clock, ShieldCheck, Activity, Mic, MicOff, Volume2, Waves, CalendarCheck } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { chatAPI, doctorsAPI } from '../api/client';
import TopBar from '../components/layout/TopBar';

interface Message {
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

declare global {
  interface Window {
    webkitSpeechRecognition: any;
  }
}

export default function CallSimulator() {
  const hospital = useAppStore((s) => s.hospital);
  const [mode, setMode] = useState<'setup' | 'calling' | 'active' | 'summary'>('setup');
  const [patientName, setPatientName] = useState('');
  const [lang, setLang] = useState('en');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  
  const assistantName = "Assistant";

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Function to speak text using browser-native Speech Synthesis (Web Speech API)
  const speak = useCallback((text: string, currentLang: string) => {
    if (!text) return;
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    
    // Map internal lang codes to BCP 47
    const langMap: Record<string, string> = {
        'en': 'en-IN', // Prioritize Indian English
        'hi': 'hi-IN',
        'ta': 'ta-IN',
        'bn': 'bn-IN'
    };
    
    const targetLang = langMap[currentLang] || 'en-US';
    utterance.lang = targetLang;
    
    // Find the best voice (Indian tone preferred)
    const bestVoice = voices.find(v => 
        v.lang === targetLang && 
        (v.name.includes('India') || v.name.includes('IN') || v.name.includes('Google') || v.name.includes('Microsoft'))
    ) || voices.find(v => v.lang.startsWith(currentLang));
    
    if (bestVoice) utterance.voice = bestVoice;
    
    // Natural tone settings
    utterance.rate = 0.95; // Slightly slower for clarity
    utterance.pitch = 1.0;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const recognition = new window.webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      // Set recognition language
      const langMap: Record<string, string> = {
          'en': 'en-US',
          'hi': 'hi-IN',
          'ta': 'ta-IN',
          'bn': 'bn-IN'
      };
      recognition.lang = langMap[lang] || 'en-US';
      
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInputText(transcript);
        handleSendMessage(undefined, transcript);
      };
      recognitionRef.current = recognition;
    }
  }, [lang]);

  const toggleListening = () => {
    if (isListening) recognitionRef.current?.stop();
    else recognitionRef.current?.start();
  };

  const startCall = async () => {
    const finalName = patientName.trim();
    if (!finalName) return;
    
    setMode('calling');
    
    // Determine greeting based on language
    const greetings: Record<string, string> = {
        'en': `Welcome to Neelkhand Hospital. I am your AI Assistant. How can I help you today?`,
        'hi': `Neelkhand Hospital mein aapka swagat hai. Main aapka AI Assistant hoon. Main aapki kya madad kar sakta hoon?`,
        'ta': `Neelkhand Hospital-ukku ungalai varaverkirom. Naan ungaludaiya AI Assistant. Naan ungalukku eppadi udavi seiya mudiyum?`,
        'bn': `Neelkhand Hospital-e apnar swagato. Ami apnar AI Assistant. Ami apnar ki bhabe sahajya korte pari?`
    };
    
    const initialGreeting = greetings[lang] || greetings['en'];

    setTimeout(async () => {
      setMode('active');
      setMessages([{ role: 'ai', content: initialGreeting, timestamp: new Date() }]);
      
      try {
        const res = await chatAPI.newConversation(finalName, lang);
        setConversationId(res.data.conversation_id);
        
        // Speak initial greeting natively
        speak(initialGreeting, lang);
      } catch (err) {
        console.error('Failed to start conversation:', err);
      }
    }, 1500);
  };

  const handleSendMessage = async (e?: React.FormEvent, overrideText?: string) => {
    if (e) e.preventDefault();
    const text = overrideText || inputText;
    if (!text.trim() || isTyping) return;

    setInputText('');
    setMessages(prev => [...prev, { role: 'user', content: text, timestamp: new Date() }]);
    setIsTyping(true);

    try {
      const res = await chatAPI.send(text, conversationId || undefined, patientName, lang);
      const aiReply = res.data.reply;
      setMessages(prev => [...prev, { role: 'ai', content: aiReply, timestamp: new Date() }]);
      
      // Use native speech synthesis instead of ElevenLabs audio
      speak(aiReply, lang);

      if (res.data.next_step === 'confirm_booking') {
        autoBook(res.data);
      }
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setIsTyping(false);
    }
  };

  const autoBook = async (triageData: any) => {
    try {
      // Trigger booking logic via backend
      // (This would normally be more complex, but for demo we assume success)
    } catch (err) {
      console.error('Auto-booking failed:', err);
    }
  };

  const endCall = async () => {
    window.speechSynthesis.cancel();
    if (conversationId) {
        try {
            await chatAPI.finish(conversationId);
        } catch (e) {
            console.error("Failed to finish conversation:", e);
        }
    }
    setMode('summary');
  };

  if (mode === 'setup') {
    return (
      <div className="animate-fade-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
        <TopBar title="New Test Call" subtitle={`Setup ${assistantName}'s clinical environment`} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
          <div className="card animate-fade-in-up" style={{ width: '400px', padding: '40px', textAlign: 'center' }}>
            <div style={{ 
              width: '80px', height: '80px', borderRadius: '30px', 
              background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', 
              justifyContent: 'center', margin: '0 auto 24px', color: 'var(--primary)'
            }}>
              <Phone size={40} />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Start Intelligent Triage</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '32px' }}>
              Test the AI voice Assistant with multi-language support and Eleven Labs synthesis.
            </p>
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <label className="label">Preferred Language</label>
              <select 
                value={lang} 
                onChange={(e) => setLang(e.target.value)} 
                className="input"
                style={{ appearance: 'auto' }}
              >
                <option value="en">English (UK/US)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="bn">Bengali (বাংলা)</option>
              </select>
            </div>
            <div style={{ textAlign: 'left', marginBottom: '32px' }}>
              <label className="label" htmlFor="patient-name-input">Patient Name</label>
              <input 
                id="patient-name-input"
                value={patientName} 
                onChange={(e) => setPatientName(e.target.value)} 
                placeholder="Enter patient name..." 
                className="input" 
                autoFocus
              />
            </div>
            <button 
              onClick={startCall} 
              className="btn-primary" 
              style={{ width: '100%', padding: '14px', justifyContent: 'center' }}
              disabled={!patientName.trim()}
            >
              Launch AI Test Call
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      <TopBar title="Live Voice Simulation" subtitle={`Conversing with Patient: ${patientName || 'John Devik'}`} />
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px', flex: 1, padding: '32px', overflow: 'hidden' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '24px' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }} ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '20px' }}>
                <div style={{ 
                  maxWidth: '80%', padding: '12px 16px', borderRadius: m.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  background: m.role === 'user' ? 'var(--primary)' : 'var(--bg-card)',
                  color: m.role === 'user' ? 'white' : 'var(--text-primary)',
                  fontSize: '14px', lineHeight: 1.5, border: m.role === 'ai' ? '1px solid var(--border)' : 'none'
                }}>
                  {m.content}
                </div>
              </div>
            ))}
            {isTyping && <div className="typing-dot" style={{ background: 'var(--primary)', margin: '10px' }} />}
          </div>
          <div style={{ background: 'var(--bg-hover)', borderRadius: '32px', padding: '12px 20px', marginTop: '20px', position: 'relative' }}>
             <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <button 
                  onClick={toggleListening} 
                  className={`btn-${isListening ? 'primary' : 'secondary'}`} 
                  style={{ 
                    width: '56px', height: '56px', borderRadius: '50%', 
                    background: isListening ? '#EF4444' : 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    boxShadow: isListening ? '0 0 20px rgba(239, 68, 68, 0.4)' : 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', zIndex: 10
                  }}
                >
                  {isListening ? <Mic size={24} color="#FFF" /> : <Mic size={24} color="var(--primary)" />}
                </button>
                
                <form onSubmit={handleSendMessage} style={{ width: '100%', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <input 
                    className="input" 
                    style={{ borderRadius: '24px', flex: 1 }}
                    value={inputText} 
                    onChange={(e) => setInputText(e.target.value)} 
                    placeholder={isListening ? "Listening..." : `Type in English, Hindi, Tamil, or Bengali...`} 
                    disabled={isTyping} 
                  />
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    style={{ width: '44px', height: '44px', borderRadius: '50%', padding: 0, justifyContent: 'center' }}
                    disabled={!inputText.trim() || isTyping}
                  >
                    <MessageSquare size={18} />
                  </button>
                </form>
             </div>
             {isListening && (
               <div style={{ position: 'absolute', top: '-30px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '4px' }}>
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="pulse" style={{ width: '3px', height: '12px', background: '#EF4444', borderRadius: '2px', animationDelay: `${i*0.1}s` }} />
                  ))}
               </div>
             )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
             <div style={{ position: 'relative', width: '140px', height: '140px', margin: '0 auto 24px' }}>
                {isSpeaking && <div className="pulse" style={{ position: 'absolute', inset: -10, borderRadius: '50%', background: 'var(--primary-glow)', opacity: 0.5 }} />}
                <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: isSpeaking ? '3px solid var(--primary)' : '2px solid var(--border)' }}>
                  {isSpeaking ? <Volume2 size={48} color="var(--primary)" /> : <User size={48} />}
                </div>
             </div>
             <h3 style={{ fontSize: '20px', fontWeight: 800 }}>{patientName || 'John Devik'}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginTop: '8px', color: '#10B981', fontWeight: 700, fontSize: '12px' }}>
                <div className="pulse" style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} /> PROBING ACTIVE • {lang.toUpperCase()}
              </div>
             <button onClick={endCall} className="btn-primary" style={{ background: '#EF4444', marginTop: '24px', width: '100%', justifyContent: 'center' }}>
               <PhoneOff size={18} /> Disconnect
             </button>
          </div>
          <div className="card" style={{ padding: '24px' }}>
            <h4 style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '20px' }}>AI Capability</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Activity size={18} color="var(--primary)" />
                <span style={{ fontSize: '13px' }}><strong>{assistantName}</strong> (Probing Intelligence)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <ShieldCheck size={18} color="#10B981" />
                <span style={{ fontSize: '13px' }}>Voice: <strong>Browser Native</strong> (Indian Tone)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
