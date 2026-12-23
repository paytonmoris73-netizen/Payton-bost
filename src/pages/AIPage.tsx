import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Bot, User, AlertCircle, Settings, Zap } from 'lucide-react';
import type { AIMessage } from '../data/types';
import { aiService } from '../engine/ai-service';
import { useApp } from '../context/AppContext';

const examplePrompts = [
  { text: 'Best gaming laptop under $1,200', category: 'tech' },
  { text: 'Which headphones have the best noise canceling?', category: 'entertainment' },
  { text: 'Compare iPhone 16 Pro and Galaxy S24 Ultra', category: 'tech' },
  { text: 'Best beginner camera for photography', category: 'tech' },
  { text: 'Which running shoes are most durable?', category: 'fitness' },
  { text: 'Best standing desk for home office', category: 'home' },
];

export function AIPage() {
  const { state } = useApp();
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const status = aiService.getStatus();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(text?: string) {
    const msgText = text || input.trim();
    if (!msgText || isTyping) return;

    const userMsg: AIMessage = { id: `m${Date.now()}`, role: 'user', content: msgText, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const isComparison = msgText.toLowerCase().includes('compare') || msgText.toLowerCase().includes('vs');
    const mentionedProducts = state.products.filter(p =>
      msgText.toLowerCase().includes(p.name.toLowerCase()) ||
      msgText.toLowerCase().includes(p.brand.toLowerCase())
    );

    const response = await aiService.sendMessage(
      [...messages, userMsg],
      {
        products: mentionedProducts.length > 0 ? mentionedProducts : undefined,
        comparisonMode: isComparison,
        userPriorities: extractPriorities(msgText),
      }
    );

    const aiMsg: AIMessage = {
      id: `m${Date.now() + 1}`,
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      products: response.products,
    };
    setMessages(prev => [...prev, aiMsg]);
    setIsTyping(false);
  }

  function extractPriorities(text: string): string[] {
    const priorities: string[] = [];
    const keywords = ['performance', 'battery', 'price', 'value', 'comfort', 'build quality', 'durability', 'design', 'camera', 'display', 'portability', 'sound', 'noise canceling', 'cooling'];
    for (const kw of keywords) {
      if (text.toLowerCase().includes(kw)) priorities.push(kw);
    }
    return priorities;
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function renderContent(text: string) {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <h4 key={i} style={{ fontWeight: 700, marginTop: 8, marginBottom: 4 }}>{line.replace(/\*\*/g, '')}</h4>;
      }
      if (line.match(/^\*\*.*\*\*$/)) {
        return <h4 key={i} style={{ fontWeight: 700, marginTop: 8, marginBottom: 4 }}>{line.replace(/\*\*/g, '')}</h4>;
      }
      if (line.match(/^\*\*.+\*\*/)) {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return <p key={i}>{parts.map((part, j) => part.startsWith('**') ? <strong key={j}>{part.replace(/\*\*/g, '')}</strong> : part)}</p>;
      }
      if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: 16, marginBottom: 2 }}>• {line.slice(2)}</div>;
      if (line.match(/^\d+\. /)) return <div key={i} style={{ paddingLeft: 16, marginBottom: 2 }}>{line}</div>;
      if (line.startsWith('*') && line.endsWith('*')) return <em key={i} style={{ color: 'var(--text-tertiary)', fontSize: 13, display: 'block', marginTop: 8 }}>{line.replace(/\*/g, '')}</em>;
      return <p key={i}>{line || <br />}</p>;
    });
  }

  return (
    <div className="ai-page">
      {messages.length === 0 ? (
        <div className="ai-welcome">
          <div className="ai-welcome-icon">
            <Sparkles size={32} />
          </div>
          <h1 className="ai-welcome-title">FINDA AI</h1>
          <p className="ai-welcome-desc">Your discovery and comparison assistant. Ask me anything about products, and I'll help you find what's worth choosing.</p>

          <div className="ai-status-bar">
            {status.available ? (
              <div className="ai-status ai-status--connected">
                <Zap size={14} /> Connected to {status.provider}
              </div>
            ) : (
              <div className="ai-status ai-status--demo">
                <AlertCircle size={14} /> Demo mode — no live AI provider is connected. Responses are placeholder demonstrations.
              </div>
            )}
          </div>

          <div className="ai-prompts-grid">
            {examplePrompts.map(prompt => (
              <button key={prompt.text} className="ai-prompt-card card card-interactive" onClick={() => handleSend(prompt.text)}>
                <span>{prompt.text}</span>
              </button>
            ))}
          </div>

          <div className="ai-integration-info">
            <Settings size={14} />
            <span>To connect a live AI provider, configure the AI service adapter in the application settings.</span>
          </div>
        </div>
      ) : (
        <div className="ai-messages">
          {messages.map(msg => (
            <div key={msg.id} className={`ai-message ${msg.role === 'assistant' ? 'ai-message--assistant' : 'ai-message--user'}`}>
              <div className={`avatar avatar-sm ${msg.role === 'assistant' ? 'ai-avatar-bot' : ''}`}>
                {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className="ai-message-content">
                <div className="ai-message-role">{msg.role === 'assistant' ? 'FINDA AI' : 'You'}</div>
                <div className="ai-message-text">{renderContent(msg.content)}</div>
                {msg.role === 'assistant' && !status.available && (
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <AlertCircle size={10} /> Demo response — not from a live AI provider
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="ai-message ai-message--assistant">
              <div className="avatar avatar-sm ai-avatar-bot"><Bot size={16} /></div>
              <div className="ai-message-content">
                <div className="ai-message-role">FINDA AI</div>
                <div className="ai-typing">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      <div className="ai-input-area">
        <div className="ai-input-box">
          <textarea
            ref={inputRef}
            className="ai-input"
            placeholder="Ask FINDA AI anything..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button className="btn btn-sm btn-primary ai-send-btn" onClick={() => handleSend()} disabled={!input.trim() || isTyping}>
            <Send size={16} />
          </button>
        </div>
        <div className="ai-input-hint">
          {status.available ? `Connected to ${status.provider}` : 'Demo mode active'} · Press Enter to send
        </div>
      </div>

      <style>{`
        .ai-page {
          display: flex; flex-direction: column; height: calc(100vh - var(--topbar-height));
          max-width: 800px; margin: 0 auto; padding: 0 var(--space-4);
        }
        .ai-welcome {
          flex: 1; display: flex; flex-direction: column; align-items: center;
          justify-content: center; text-align: center; padding: var(--space-8);
        }
        .ai-welcome-icon {
          width: 64px; height: 64px; border-radius: var(--radius-xl);
          background: var(--brand-accent-soft); color: var(--brand-accent);
          display: flex; align-items: center; justify-content: center; margin-bottom: var(--space-5);
        }
        .ai-welcome-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: var(--space-2); }
        .ai-welcome-desc { font-size: 15px; color: var(--text-secondary); max-width: 480px; margin-bottom: var(--space-4); }
        .ai-status-bar { margin-bottom: var(--space-6); }
        .ai-status {
          display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-4);
          border-radius: var(--radius-md); font-size: 13px;
        }
        .ai-status--demo { background: var(--warning-bg); color: var(--warning); }
        .ai-status--connected { background: var(--success-bg); color: var(--success); }
        .ai-prompts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-3); width: 100%; max-width: 560px; }
        .ai-prompt-card { padding: var(--space-3) var(--space-4); font-size: 13px; text-align: left; color: var(--text-secondary); }
        .ai-integration-info {
          display: flex; align-items: center; gap: var(--space-2); margin-top: var(--space-6);
          font-size: 12px; color: var(--text-tertiary);
        }
        .ai-messages { flex: 1; overflow-y: auto; padding: var(--space-6) 0; display: flex; flex-direction: column; gap: var(--space-5); }
        .ai-message { display: flex; gap: var(--space-3); }
        .ai-avatar-bot { background: var(--brand-accent-soft); color: var(--brand-accent); }
        .ai-message-role { font-size: 12px; font-weight: 600; margin-bottom: 4px; color: var(--text-tertiary); }
        .ai-message-text { font-size: 14px; line-height: 1.7; color: var(--text-primary); }
        .ai-message-text p { margin-bottom: 4px; }
        .ai-message--user .ai-message-text { color: var(--text-secondary); }
        .ai-typing { display: flex; gap: 4px; padding: 8px 0; }
        .ai-typing span {
          width: 8px; height: 8px; border-radius: 50%; background: var(--text-tertiary);
          animation: typingBounce 1.2s ease-in-out infinite;
        }
        .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
        .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
        .ai-input-area { flex-shrink: 0; padding: var(--space-4) 0 var(--space-6); }
        .ai-input-box {
          display: flex; align-items: flex-end; gap: var(--space-2);
          background: var(--bg-primary); border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg); padding: var(--space-2) var(--space-3);
        }
        .ai-input-box:focus-within { border-color: var(--brand-accent); box-shadow: 0 0 0 3px var(--brand-accent-soft); }
        .ai-input {
          flex: 1; border: none; background: transparent; padding: var(--space-2) 0;
          font-size: 14px; outline: none; resize: none; min-height: 24px; max-height: 120px;
        }
        .ai-send-btn { padding: 8px; border-radius: var(--radius-md); }
        .ai-input-hint { text-align: center; font-size: 11px; color: var(--text-tertiary); margin-top: var(--space-2); }
        @media (max-width: 768px) {
          .ai-prompts-grid { grid-template-columns: 1fr; }
          .ai-welcome { padding: var(--space-4); }
        }
      `}</style>
    </div>
  );
}
