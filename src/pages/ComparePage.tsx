import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, MessageSquare, Eye, Star, Search, SlidersHorizontal } from 'lucide-react';
import { demoComparisons, formatNumber } from '../data/demo-data';
import { useApp } from '../context/AppContext';

type SortOption = 'popular' | 'newest' | 'most-voted';
type FilterTab = 'all' | 'featured' | 'mine';

export function ComparePage() {
  const navigate = useNavigate();
  const { state } = useApp();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [searchQuery, setSearchQuery] = useState('');

  const allComparisons = useMemo(() => {
    const userCreated = state.userComparisons.map(uc => ({
      ...uc,
      isUserCreated: true as const,
    }));
    const demo = demoComparisons.map(dc => ({
      ...dc,
      isUserCreated: false as const,
    }));
    return [...userCreated, ...demo];
  }, [state.userComparisons]);

  const filteredComparisons = useMemo(() => {
    let results = [...allComparisons];

    if (activeTab === 'featured') results = results.filter(c => c.status === 'featured');
    if (activeTab === 'mine') results = results.filter(c => c.isUserCreated);

    if (categoryFilter) results = results.filter(c => c.category === categoryFilter);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      results = results.filter(c =>
        c.title.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'newest': results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
      case 'most-voted': results.sort((a, b) => (b.voteCountA + b.voteCountB) - (a.voteCountA + a.voteCountB)); break;
      default: results.sort((a, b) => b.viewCount - a.viewCount);
    }

    return results;
  }, [allComparisons, activeTab, categoryFilter, sortBy, searchQuery]);

  const categories = [...new Set(allComparisons.map(c => c.category))];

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
          <div className="compare-search-row">
            <div className="compare-search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search comparisons..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="compare-body container">
        <div className="compare-controls">
          <div className="tabs">
            {(['all', 'featured', 'mine'] as FilterTab[]).map(tab => (
              <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab === 'all' ? 'All' : tab === 'featured' ? 'Featured' : `My Comparisons (${state.userComparisons.length})`}
              </button>
            ))}
          </div>
          <div className="compare-sort-row">
            <select className="compare-sort-select" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="compare-sort-select" value={sortBy} onChange={e => setSortBy(e.target.value as SortOption)}>
              <option value="popular">Most Viewed</option>
              <option value="newest">Newest</option>
              <option value="most-voted">Most Voted</option>
            </select>
          </div>
        </div>

        {filteredComparisons.length === 0 ? (
          <div className="empty-state">
            <SlidersHorizontal size={48} />
            <h3>No comparisons found</h3>
            <p>{activeTab === 'mine' ? 'Create your first comparison to see it here.' : 'Try adjusting your filters.'}</p>
            {activeTab === 'mine' && (
              <button className="btn btn-md btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/compare/new')}>
                <Plus size={16} /> Create Comparison
              </button>
            )}
          </div>
        ) : (
          <div className="compare-list">
            {filteredComparisons.map(comp => {
              const totalVotes = comp.voteCountA + comp.voteCountB;
              const pctA = totalVotes > 0 ? Math.round((comp.voteCountA / totalVotes) * 100) : 50;
              return (
                <div key={comp.id} className="compare-item card card-interactive" onClick={() => navigate(`/compare/${comp.id}`)}>
                  <div className="compare-item-left">
                    {comp.status === 'featured' && <div className="compare-item-featured"><Star size={12} /> Featured</div>}
                    {comp.isUserCreated && <div className="compare-item-yours">Your comparison</div>}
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
                      {comp.items.length > 2 && (
                        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4, textAlign: 'center' }}>
                          +{comp.items.length - 2} more items
                        </div>
                      )}
                    </div>
                    <div className="compare-item-stats">
                      <span><TrendingUp size={13} /> {formatNumber(totalVotes)}</span>
                      <span><MessageSquare size={13} /> {comp.commentCount}</span>
                      <span><Eye size={13} /> {formatNumber(comp.viewCount)}</span>
                    </div>
                    {!comp.isUserCreated && <span className="demo-indicator">Demo data</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
        .compare-search-row { margin-top: var(--space-4); }
        .compare-search-box {
          display: flex; align-items: center; gap: var(--space-2); background: var(--bg-secondary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-lg); padding: 0 var(--space-3);
          color: var(--text-tertiary);
        }
        .compare-search-box:focus-within { border-color: var(--brand-accent); }
        .compare-search-box input { flex: 1; border: none; background: transparent; padding: 10px 0; font-size: 14px; outline: none; }
        .compare-body { padding-top: var(--space-5); padding-bottom: var(--space-16); }
        .compare-controls { margin-bottom: var(--space-5); }
        .compare-sort-row { display: flex; gap: var(--space-3); margin-top: var(--space-4); }
        .compare-sort-select {
          padding: 6px 12px; font-size: 13px; border: 1px solid var(--border-primary);
          border-radius: var(--radius-md); background: var(--bg-primary); color: var(--text-secondary);
        }
        .compare-list { display: flex; flex-direction: column; gap: var(--space-4); }
        .compare-item { display: flex; gap: var(--space-6); padding: var(--space-5); }
        .compare-item-left { flex: 1; min-width: 0; }
        .compare-item-right { width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: var(--space-3); }
        .compare-item-featured { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: var(--warning); margin-bottom: var(--space-2); }
        .compare-item-yours { font-size: 11px; font-weight: 600; color: var(--brand-accent); margin-bottom: var(--space-2); }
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
          .compare-sort-row { flex-wrap: wrap; }
        }
      `}</style>
    </div>
  );
}
