import { useState, useRef, useEffect } from 'react';
import { Send, Plus, AlertTriangle } from 'lucide-react';
import { chatAPI } from '../../api/client';
import { useChatStore } from '../../store/chatStore';
import type { ChatResponse, Message } from '../../types';
import MessageBubble from './MessageBubble';
import BookingPanel from './BookingPanel';

export default function ChatWindow() {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const store = useChatStore();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [store.messages, store.isLoading]);

  const startNewSession = async () => {
    store.reset();
    try {
      const res = await chatAPI.newConversation();
      store.setConversationId(res.data.conversation_id);
    } catch {}
    // Send greeting
    const greeting: Message = {
      role: 'assistant',
      content: "Hello! I'm your medical appointment assistant. How can I help you today? Please describe your symptoms or tell me what type of appointment you need.",
      timestamp: new Date().toISOString(),
    };
    store.addMessage(greeting);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (store.messages.length === 0) {
      startNewSession();
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || store.isLoading) return;
    const userMsg: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };
    store.addMessage(userMsg);
    const sentText = input.trim();
    setInput('');
    store.setLoading(true);

    try {
      const res = await chatAPI.send(
        sentText,
        store.conversationId || undefined,
        store.patientName || undefined,
      );
      const data: ChatResponse = res.data;
      const aiMsg: Message = {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      store.addMessage(aiMsg);
      store.applyResponse(data);
    } catch (err: any) {
      const errMsg: Message = {
        role: 'assistant',
        content: 'I apologize, I encountered an issue. Please try again or contact the hospital directly.',
        timestamp: new Date().toISOString(),
      };
      store.addMessage(errMsg);
    } finally {
      store.setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const urgencyColor = {
    low: '#10B981',
    medium: '#F59E0B',
    high: '#EF4444',
  }[store.urgency];

  return (
    <div style={{ display: 'flex', height: '100%', gap: '0' }}>
      {/* Chat area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        background: 'var(--bg-primary)', borderRight: '1px solid var(--border)',
      }}>
        {/* Chat header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'var(--bg-secondary)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: '#10B981', boxShadow: '0 0 8px #10B981',
            }} />
            <span style={{ fontWeight: 600, fontSize: '14px' }}>Patient Chat Session</span>
            {store.conversationId && (
              <span style={{ fontSize: '11px', color: '#374151', fontFamily: 'monospace' }}>
                #{store.conversationId.slice(-6)}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {store.urgency === 'high' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#F87171', fontSize: '12px' }}>
                <AlertTriangle size={13} />
                <span>High Urgency</span>
              </div>
            )}
            {store.symptoms.length > 0 && (
              <div style={{
                fontSize: '11px', color: urgencyColor,
                background: `${urgencyColor}15`,
                border: `1px solid ${urgencyColor}30`,
                padding: '2px 8px', borderRadius: '100px',
              }}>
                {store.urgency.toUpperCase()} URGENCY
              </div>
            )}
            <button className="btn-secondary" onClick={startNewSession} style={{ padding: '6px 12px', fontSize: '12px' }}>
              <Plus size={13} />
              New Session
            </button>
          </div>
        </div>

        {/* Messages */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '20px',
          display: 'flex', flexDirection: 'column', gap: '12px',
        }}>
          {store.messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} index={i} />
          ))}

          {/* Typing indicator */}
          {store.isLoading && (
            <div className="animate-fade-in" style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #3B82F6, #6366F1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '14px', flexShrink: 0,
              }}>🏥</div>
              <div className="chat-bubble-ai" style={{ display: 'flex', gap: '4px', alignItems: 'center', padding: '14px 16px' }}>
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Detected symptoms chip row */}
        {store.symptoms.length > 0 && (
          <div style={{
            padding: '10px 20px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center',
          }}>
            <span style={{ fontSize: '11px', color: '#374151', fontWeight: 600 }}>DETECTED:</span>
            {store.symptoms.map((s, i) => (
              <span key={i} className="badge badge-blue" style={{ fontSize: '11px' }}>{s}</span>
            ))}
          </div>
        )}

        {/* Input area */}
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg-secondary)',
          display: 'flex', gap: '10px', alignItems: 'center',
        }}>
          <input
            ref={inputRef}
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your symptoms..."
            disabled={store.isLoading || store.bookingConfirmed}
            style={{ flex: 1 }}
            id="chat-input"
          />
          <button
            className="btn-primary"
            onClick={handleSend}
            disabled={!input.trim() || store.isLoading || store.bookingConfirmed}
            style={{ padding: '10px 16px', flexShrink: 0 }}
            id="chat-send-btn"
          >
            <Send size={15} />
          </button>
        </div>
      </div>

      {/* Booking panel */}
      <BookingPanel />
    </div>
  );
}
