import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Bot, User, AlertCircle } from 'lucide-react';
import type { AIMessage } from '../data/types';

const examplePrompts = [
  'Best gaming laptop under $1,200',
  'Which headphones have the best noise canceling?',
  'Compare iPhone 16 Pro and Galaxy S24 Ultra',
  'Best beginner camera for photography',
  'Which running shoes are most durable?',
  'Best standing desk for home office',
];

const demoResponses: Record<string, string> = {
  default: `I'd be happy to help you find the right option! To give you the best recommendations, I'll analyze products based on specifications, community ratings, and expert reviews.

**Here's what I can help with:**
- Finding products that match your specific needs and budget
- Comparing options side by side with detailed quality breakdowns
- Explaining the tradeoffs between different choices
- Highlighting what matters most for your use case

This is a demonstration of the FINDA AI assistant interface. When connected to a live AI provider, I'll be able to provide real-time, personalized recommendations based on current product data and community insights.

*Note: This response is a demo placeholder. No live AI connection is active.*`,
};

export function AIPage() {
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend() {
    if (!input.trim() || isTyping) return;
    const userMsg: AIMessage = { id: `m${Date.now()}`, role: 'user', content: input.trim(), timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const aiMsg: AIMessage = {
        id: `m${Date.now() + 1}`,
        role: 'assistant',
        content: demoResponses.default,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1500);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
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
          <div className="ai-welcome-notice">
            <AlertCircle size={16} />
            <span>Demo mode — no live AI provider is connected. Responses are placeholder demonstrations.</span>
          </div>
          <div className="ai-prompts-grid">
            {examplePrompts.map(prompt => (
              <button key={prompt} className="ai-prompt-card card card-interactive" onClick={() => { setInput(prompt); inputRef.current?.focus(); }}>
                <span>{prompt}</span>
              </button>
            ))}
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
                <div className="ai-message-text">{msg.content.split('\n').map((line, i) => {
                  if (line.startsWith('**') && line.endsWith('**')) return <strong key={i}>{line.replace(/\*\*/g, '')}</strong>;
                  if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: 16 }}>{line}</div>;
                  if (line.startsWith('*') && line.endsWith('*')) return <em key={i} style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>{line.replace(/\*/g, '')}</em>;
                  return <p key={i}>{line || <br />}</p>;
                })}</div>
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
          <button className="btn btn-sm btn-primary ai-send-btn" onClick={handleSend} disabled={!input.trim() || isTyping}>
            <Send size={16} />
          </button>
        </div>
        <div className="ai-input-hint">Demo mode active. Press Enter to send.</div>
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
        .ai-welcome-notice {
          display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-4);
          background: var(--warning-bg); color: var(--warning); border-radius: var(--radius-md);
          font-size: 13px; margin-bottom: var(--space-6);
        }
        .ai-prompts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-3); width: 100%; max-width: 560px; }
        .ai-prompt-card { padding: var(--space-3) var(--space-4); font-size: 13px; text-align: left; color: var(--text-secondary); }
        .ai-messages { flex: 1; overflow-y: auto; padding: var(--space-6) 0; display: flex; flex-direction: column; gap: var(--space-5); }
        .ai-message { display: flex; gap: var(--space-3); }
        .ai-avatar-bot { background: var(--brand-accent-soft); color: var(--brand-accent); }
        .ai-message-role { font-size: 12px; font-weight: 600; margin-bottom: 4px; color: var(--text-tertiary); }
        .ai-message-text { font-size: 14px; line-height: 1.7; color: var(--text-primary); }
        .ai-message-text p { margin-bottom: 8px; }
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
