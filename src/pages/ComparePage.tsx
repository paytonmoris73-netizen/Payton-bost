import { useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, MessageSquare, Eye, Star } from 'lucide-react';
import { demoComparisons, formatNumber } from '../data/demo-data';

export function ComparePage() {
  const navigate = useNavigate();

  return (
    <div className="compare-page">
      <div className="compare-header">
        <div className="container">
          <div className="compare-header-row">
            <div>
              <h1 className="compare-page-title">Comparisons</h1>
              <p className="compare-page-subtitle">See how products stack up against each other</p>
            </div>
            <button className="btn btn-md btn-primary" onClick={() => navigate('/compare/new')}>
              <Plus size={16} /> New Comparison
            </button>
          </div>
        </div>
      </div>

      <div className="compare-body container">
        <div className="tabs" style={{ marginBottom: 'var(--space-5)' }}>
          <button className="tab active">All</button>
          <button className="tab">Featured</button>
          <button className="tab">Technology</button>
          <button className="tab">Gaming</button>
          <button className="tab">Fitness</button>
        </div>

        <div className="compare-list">
          {demoComparisons.map(comp => {
            const totalVotes = comp.voteCountA + comp.voteCountB;
            const pctA = totalVotes > 0 ? Math.round((comp.voteCountA / totalVotes) * 100) : 50;
            return (
              <div key={comp.id} className="compare-item card card-interactive" onClick={() => navigate(`/compare/${comp.id}`)}>
                <div className="compare-item-left">
                  {comp.status === 'featured' && <div className="compare-item-featured"><Star size={12} /> Featured</div>}
                  <div className="compare-item-category badge badge--default">{comp.category}</div>
                  <h3 className="compare-item-title">{comp.title}</h3>
                  <p className="compare-item-desc line-clamp-2">{comp.description}</p>
                  <div className="compare-item-author">
                    <div className="avatar avatar-sm">{comp.author.displayName.charAt(0)}</div>
                    <span>{comp.author.displayName}</span>
                  </div>
                </div>
                <div className="compare-item-right">
                  <div className="compare-item-vs-box">
                    <div className="compare-item-option">
                      <div className="compare-item-option-name truncate">{comp.items[0]?.product.name}</div>
                      <div className="compare-item-option-score" style={{ color: 'var(--brand-accent)' }}>{pctA}%</div>
                    </div>
                    <div className="vote-bar" style={{ margin: '8px 0' }}>
                      <div className="vote-bar__a" style={{ width: `${pctA}%` }} />
                      <div className="vote-bar__b" style={{ width: `${100 - pctA}%` }} />
                    </div>
                    <div className="compare-item-option">
                      <div className="compare-item-option-name truncate">{comp.items[1]?.product.name}</div>
                      <div className="compare-item-option-score" style={{ color: 'var(--score-excellent)' }}>{100 - pctA}%</div>
                    </div>
                  </div>
                  <div className="compare-item-stats">
                    <span><TrendingUp size={13} /> {formatNumber(totalVotes)}</span>
                    <span><MessageSquare size={13} /> {comp.commentCount}</span>
                    <span><Eye size={13} /> {formatNumber(comp.viewCount)}</span>
                  </div>
                  <span className="demo-indicator">Demo data</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .compare-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-8) 0 var(--space-6);
        }
        .compare-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
        .compare-page-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
        .compare-page-subtitle { font-size: 14px; color: var(--text-secondary); margin-top: var(--space-1); }
        .compare-body { padding-top: var(--space-5); padding-bottom: var(--space-16); }
        .compare-list { display: flex; flex-direction: column; gap: var(--space-4); }
        .compare-item {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-5);
        }
        .compare-item-left { flex: 1; min-width: 0; }
        .compare-item-right { width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: var(--space-3); }
        .compare-item-featured { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: var(--warning); margin-bottom: var(--space-2); }
        .compare-item-category { margin-bottom: var(--space-2); }
        .compare-item-title { font-size: 17px; font-weight: 700; margin-bottom: var(--space-2); }
        .compare-item-desc { font-size: 13px; color: var(--text-secondary); margin-bottom: var(--space-3); }
        .compare-item-author { display: flex; align-items: center; gap: var(--space-2); font-size: 13px; color: var(--text-secondary); }
        .compare-item-vs-box { background: var(--bg-secondary); border-radius: var(--radius-md); padding: var(--space-3); }
        .compare-item-option { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
        .compare-item-option-name { font-size: 13px; font-weight: 500; }
        .compare-item-option-score { font-size: 15px; font-weight: 700; flex-shrink: 0; }
        .compare-item-stats { display: flex; gap: var(--space-4); font-size: 12px; color: var(--text-tertiary); }
        .compare-item-stats span { display: flex; align-items: center; gap: 4px; }
        @media (max-width: 768px) {
          .compare-item { flex-direction: column; }
          .compare-item-right { width: 100%; }
          .compare-header-row { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}
