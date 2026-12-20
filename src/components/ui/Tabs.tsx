import { useState, ReactNode } from 'react';

interface Tab {
  id: string;
  label: string;
  content: ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
}

export function Tabs({ tabs, defaultTab }: TabsProps) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.id);
  const activeTab = tabs.find(t => t.id === active);

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: '2px',
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '24px',
        overflowX: 'auto',
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            style={{
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: 500,
              color: active === tab.id ? 'var(--color-text)' : 'var(--color-text-tertiary)',
              borderBottom: `2px solid ${active === tab.id ? 'var(--color-primary)' : 'transparent'}`,
              transition: 'all var(--transition-fast)',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              marginBottom: '-1px',
            }}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span style={{
                fontSize: '11px',
                padding: '1px 6px',
                borderRadius: 'var(--radius-full)',
                background: active === tab.id ? 'var(--color-primary-muted)' : 'rgba(255,255,255,0.06)',
                color: active === tab.id ? 'var(--color-primary)' : 'var(--color-text-tertiary)',
              }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>
      {activeTab && activeTab.content}
    </div>
  );
}
