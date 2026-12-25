import { useMemo, useState } from 'react';
import { Trophy, Search, Check, X, ChevronDown, ChevronRight, Info, AlertCircle, Equal } from 'lucide-react';
import type { Product, QualityCriterion } from '../../data/types';
import { getScoreColor } from '../../data/demo-data';
import { buildSpecComparison, buildFeatureMatrix, buildQualityMatrix, type SpecRow } from '../../engine/spec-compare';
import { compareProducts, getScoreExplanation } from '../../engine/quality';

const COLORS = ['var(--brand-accent)', 'var(--score-excellent)', 'var(--info)', 'var(--warning)'];
const colorFor = (i: number) => COLORS[i % COLORS.length];

type Tab = 'specs' | 'features' | 'quality';

interface Props {
  products: Product[];
  criteria: QualityCriterion[];
  categoryId: string;
}

/**
 * Full side-by-side comparison: every part, speed and quality score for every
 * item, grouped and searchable, with the better value highlighted wherever the
 * specs can be measured fairly.
 */
export function FullComparison({ products, criteria, categoryId }: Props) {
  const specs = useMemo(() => buildSpecComparison(products), [products]);
  const features = useMemo(() => buildFeatureMatrix(products), [products]);
  const quality = useMemo(() => buildQualityMatrix(products), [products]);
  const assessments = useMemo(() => compareProducts(products, criteria, categoryId).assessments, [products, criteria, categoryId]);

  const [tab, setTab] = useState<Tab>('specs');
  const [query, setQuery] = useState('');
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [openQuality, setOpenQuality] = useState<string | null>(null);

  const cols = products.length;
  const gridCols = `minmax(120px, 180px) repeat(${cols}, minmax(0, 1fr))`;

  const q = query.trim().toLowerCase();
  const visibleGroups = specs.groups
    .filter(g => groupFilter === 'all' || g.id === groupFilter)
    .map(g => ({
      ...g,
      rows: g.rows.filter(r => (!onlyDiff || r.differs) && (!q || r.key.toLowerCase().includes(q) || r.values.some(v => v.toLowerCase().includes(q)))),
    }))
    .filter(g => g.rows.length > 0);
  const shownRows = visibleGroups.reduce((n, g) => n + g.rows.length, 0);

  const leader = (() => {
    const max = Math.max(...specs.winsByProduct);
    const at = specs.winsByProduct.map((w, i) => (w === max ? i : -1)).filter(i => i >= 0);
    return max > 0 && at.length === 1 ? at[0] : null;
  })();

  function renderHeaderRow() {
    return (
      <div className="fc-row fc-row--head" style={{ gridTemplateColumns: gridCols }}>
        <div className="fc-key" />
        {products.map((p, i) => (
          <div key={p.id} className="fc-head-cell" style={{ borderBottomColor: colorFor(i) }}>
            <span className="fc-dot" style={{ background: colorFor(i) }} />
            <span className="fc-head-name">{p.name}</span>
          </div>
        ))}
      </div>
    );
  }

  function renderSpecRow(r: SpecRow) {
    return (
      <div key={r.key} className={`fc-row ${r.differs ? 'fc-row--diff' : ''}`} style={{ gridTemplateColumns: gridCols }}>
        <div className="fc-key">
          <span>{r.key}</span>
          {r.comparable && !r.tie && r.reason && <span className="fc-key-note">Better: {r.reason}</span>}
          {r.comparable && r.tie && <span className="fc-key-note"><Equal size={11} /> Tie</span>}
        </div>
        {r.values.map((v, i) => {
          const win = r.winners.includes(i);
          return (
            <div key={i} className={`fc-val ${win ? 'fc-val--win' : ''}`} style={win ? { borderColor: colorFor(i) } : undefined}>
              <span className="fc-mobile-name" style={{ color: colorFor(i) }}>{products[i].name}</span>
              <span className="fc-val-text">
                {v}
                {win && <Trophy size={12} className="fc-trophy" style={{ color: colorFor(i) }} aria-label="Better on paper" />}
              </span>
              {r.bars[i] !== null && (
                <div className="fc-bar" aria-hidden="true">
                  <div className="fc-bar-fill" style={{ width: `${Math.max(r.bars[i]!, 4)}%`, background: colorFor(i), opacity: win || r.tie ? 1 : 0.45 }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="fc card">
      <div className="fc-top">
        <div>
          <h3 className="fc-title">Full side-by-side comparison</h3>
          <p className="fc-sub">Every part, speed and quality score for each item.</p>
        </div>
        <span className="demo-indicator">Demo specs</span>
      </div>

      {/* Scoreboard */}
      <div className="fc-scoreboard" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {products.map((p, i) => (
          <div key={p.id} className={`fc-score-card ${leader === i ? 'fc-score-card--lead' : ''}`} style={{ borderTopColor: colorFor(i) }}>
            <div className="fc-score-name">{p.name}</div>
            <div className="fc-score-wins" style={{ color: colorFor(i) }}>{specs.winsByProduct[i]}</div>
            <div className="fc-score-label">specs better on paper</div>
            {leader === i && <span className="fc-lead-tag"><Trophy size={11} /> Leads on specs</span>}
          </div>
        ))}
      </div>
      <div className="fc-explain">
        <Info size={13} />
        <span>
          {specs.measurable} of {specs.totalRows} specs can be measured fairly, and {specs.ties} of those are ties.
          The other {specs.totalRows - specs.measurable} are shown side by side without a winner, because they're
          different kinds of parts or there's no number to compare.
        </span>
      </div>

      {/* Tabs */}
      <div className="tabs fc-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'specs'} className={`tab ${tab === 'specs' ? 'active' : ''}`} onClick={() => setTab('specs')}>
          All specs ({specs.totalRows})
        </button>
        <button role="tab" aria-selected={tab === 'features'} className={`tab ${tab === 'features' ? 'active' : ''}`} onClick={() => setTab('features')}>
          Features ({features.length})
        </button>
        <button role="tab" aria-selected={tab === 'quality'} className={`tab ${tab === 'quality' ? 'active' : ''}`} onClick={() => setTab('quality')}>
          Quality ({quality.length})
        </button>
      </div>

      {tab === 'specs' && (
        <div className="fc-panel">
          <div className="fc-controls">
            <div className="fc-search">
              <Search size={14} />
              <input
                className="input"
                placeholder="Find a spec, like battery or speed"
                value={query}
                onChange={e => setQuery(e.target.value)}
                aria-label="Search specs"
              />
            </div>
            <label className="fc-toggle">
              <input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} />
              Only show differences ({specs.differingRows})
            </label>
          </div>
          <div className="fc-chips">
            <button className={`fc-chip ${groupFilter === 'all' ? 'fc-chip--on' : ''}`} onClick={() => setGroupFilter('all')}>All</button>
            {specs.groups.map(g => (
              <button key={g.id} className={`fc-chip ${groupFilter === g.id ? 'fc-chip--on' : ''}`} onClick={() => setGroupFilter(g.id)}>
                {g.label} <span className="fc-chip-count">{g.rows.length}</span>
              </button>
            ))}
          </div>

          <div className="fc-table">
            {renderHeaderRow()}
            {visibleGroups.map(g => {
              const isCollapsed = collapsed[g.id] && !q;
              const groupWins = products.map((_, i) => g.rows.filter(r => r.winners.includes(i)).length);
              return (
                <div key={g.id} className="fc-group">
                  <button className="fc-group-head" onClick={() => setCollapsed(c => ({ ...c, [g.id]: !c[g.id] }))} aria-expanded={!isCollapsed}>
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    <span className="fc-group-label">{g.label}</span>
                    <span className="fc-group-hint">{g.hint}</span>
                    <span className="fc-group-wins">
                      {groupWins.some(w => w > 0) && products.map((p, i) => groupWins[i] > 0 && (
                        <span key={p.id} className="fc-group-win" style={{ color: colorFor(i) }}>
                          <Trophy size={10} /> {groupWins[i]}
                        </span>
                      ))}
                    </span>
                  </button>
                  {!isCollapsed && g.rows.map(renderSpecRow)}
                </div>
              );
            })}
            {shownRows === 0 && (
              <div className="fc-empty">No specs match{q ? ` "${query}"` : ''}. Try another word or turn off "Only show differences".</div>
            )}
          </div>
        </div>
      )}

      {tab === 'features' && (
        <div className="fc-panel">
          <div className="fc-table">
            {renderHeaderRow()}
            {features.map(f => {
              const count = f.has.filter(Boolean).length;
              const unique = count === 1 && products.length > 1;
              return (
                <div key={f.feature} className={`fc-row ${count < products.length ? 'fc-row--diff' : ''}`} style={{ gridTemplateColumns: gridCols }}>
                  <div className="fc-key">
                    <span>{f.feature}</span>
                    {unique && <span className="fc-key-note">Only {products[f.has.indexOf(true)].name} lists this</span>}
                  </div>
                  {f.has.map((has, i) => (
                    <div key={i} className={`fc-val fc-val--center ${has ? 'fc-val--has' : ''}`}>
                      <span className="fc-mobile-name" style={{ color: colorFor(i) }}>{products[i].name}</span>
                      {has
                        ? <Check size={16} style={{ color: colorFor(i) }} aria-label="Has it" />
                        : <X size={16} style={{ color: 'var(--text-tertiary)' }} aria-label="Not listed" />}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="fc-explain" style={{ marginTop: 12 }}>
            <Info size={13} /> A cross means the feature isn't listed for that item, not that it's proven missing.
          </div>
        </div>
      )}

      {tab === 'quality' && (
        <div className="fc-panel">
          <div className="fc-table">
            {renderHeaderRow()}
            <div className="fc-row fc-row--overall" style={{ gridTemplateColumns: gridCols }}>
              <div className="fc-key"><span>Overall score</span></div>
              {products.map((p, i) => (
                <div key={p.id} className="fc-val">
                  <span className="fc-mobile-name" style={{ color: colorFor(i) }}>{p.name}</span>
                  <span className="fc-overall" style={{ color: getScoreColor(p.overallScore || 0) }}>{p.overallScore ?? '—'}</span>
                </div>
              ))}
            </div>
            <div className="fc-row" style={{ gridTemplateColumns: gridCols }}>
              <div className="fc-key"><span>Community rating</span></div>
              {products.map((p, i) => (
                <div key={p.id} className="fc-val">
                  <span className="fc-mobile-name" style={{ color: colorFor(i) }}>{p.name}</span>
                  <span className="fc-val-text">
                    {p.communityRating ? `${p.communityRating} / 5` : '—'}
                    {p.reviewCount ? <span className="fc-muted"> · {p.reviewCount.toLocaleString()} reviews</span> : null}
                  </span>
                </div>
              ))}
            </div>
            {quality.map(row => {
              const isOpen = openQuality === row.criterion;
              const criterion = criteria.find(c => c.label === row.criterion) || { key: row.criterion, label: row.criterion };
              return (
                <div key={row.criterion}>
                  <button
                    className={`fc-row fc-row--button ${row.winners.length ? 'fc-row--diff' : ''}`}
                    style={{ gridTemplateColumns: gridCols }}
                    onClick={() => setOpenQuality(isOpen ? null : row.criterion)}
                    aria-expanded={isOpen}
                  >
                    <div className="fc-key">
                      <span>{row.criterion} {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                      {row.tie && <span className="fc-key-note"><Equal size={11} /> Tie</span>}
                    </div>
                    {row.scores.map((s, i) => {
                      const win = row.winners.includes(i);
                      return (
                        <div key={i} className={`fc-val ${win ? 'fc-val--win' : ''}`} style={win ? { borderColor: colorFor(i) } : undefined}>
                          <span className="fc-mobile-name" style={{ color: colorFor(i) }}>{products[i].name}</span>
                          <span className="fc-val-text" style={{ fontWeight: 700, color: s !== null ? getScoreColor(s) : undefined }}>
                            {s ?? '—'}
                            {win && <Trophy size={12} className="fc-trophy" style={{ color: colorFor(i) }} />}
                          </span>
                          {s !== null && (
                            <div className="fc-bar"><div className="fc-bar-fill" style={{ width: `${s}%`, background: getScoreColor(s) }} /></div>
                          )}
                        </div>
                      );
                    })}
                  </button>
                  {isOpen && (
                    <div className="fc-quality-explain fade-in">
                      {products.map((p, i) => {
                        const ws = assessments[i]?.scores.find(x => x.criterion === row.criterion);
                        const own = p.qualityScores.find(x => x.criterion === row.criterion);
                        const ex = ws ? getScoreExplanation(criterion, ws) : null;
                        return (
                          <div key={p.id} className="fc-quality-explain-item">
                            <strong style={{ color: colorFor(i) }}>{p.name}</strong>
                            {own?.explanation && <div>{own.explanation}</div>}
                            {ex ? (
                              <>
                                <div><strong>How it's scored:</strong> {ex.howCalculated}</div>
                                <div><strong>Confidence:</strong> {ex.confidenceLevel}</div>
                              </>
                            ) : (
                              <div className="fc-muted">No score for this item yet.</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="comp-scores-note" style={{ marginTop: 12 }}>
            <AlertCircle size={14} /> All scores shown are demonstration data for illustration purposes only.
          </div>
        </div>
      )}

      <style>{`
        .fc { padding: var(--space-5); }
        .fc-top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-3); margin-bottom: var(--space-4); }
        .fc-title { font-size: 18px; font-weight: 800; letter-spacing: -0.01em; }
        .fc-sub { font-size: 13px; color: var(--text-secondary); margin-top: 2px; }

        .fc-scoreboard { display: grid; gap: var(--space-3); }
        .fc-score-card { border: 1px solid var(--border-primary); border-top: 3px solid; border-radius: var(--radius-lg); padding: var(--space-3) var(--space-4); text-align: center; position: relative; }
        .fc-score-card--lead { background: var(--bg-secondary); }
        .fc-score-name { font-size: 13px; font-weight: 600; }
        .fc-score-wins { font-size: 32px; font-weight: 800; line-height: 1.1; margin-top: 4px; }
        .fc-score-label { font-size: 11px; color: var(--text-tertiary); }
        .fc-lead-tag { display: inline-flex; align-items: center; gap: 4px; margin-top: 6px; font-size: 11px; font-weight: 600; color: var(--text-secondary); }
        .fc-explain { display: flex; gap: 8px; align-items: flex-start; font-size: 12px; color: var(--text-tertiary); margin-top: var(--space-3); line-height: 1.5; }
        .fc-explain svg { flex-shrink: 0; margin-top: 2px; }

        .fc-tabs { margin-top: var(--space-5); overflow-x: auto; }
        .fc-panel { padding-top: var(--space-4); }
        .fc-controls { display: flex; gap: var(--space-3); align-items: center; flex-wrap: wrap; }
        .fc-search { position: relative; flex: 1; min-width: 200px; }
        .fc-search svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); }
        .fc-search .input { padding-left: 32px; }
        .fc-toggle { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); cursor: pointer; white-space: nowrap; }
        .fc-chips { display: flex; gap: 6px; flex-wrap: wrap; margin: var(--space-3) 0; }
        .fc-chip { font-size: 12px; padding: 5px 10px; border-radius: var(--radius-full); border: 1px solid var(--border-primary); color: var(--text-secondary); transition: all var(--transition-fast); }
        .fc-chip:hover { border-color: var(--border-strong); color: var(--text-primary); }
        .fc-chip--on { background: var(--brand-primary); border-color: var(--brand-primary); color: var(--text-inverse); }
        .fc-chip--on:hover { color: var(--text-inverse); }
        .fc-chip-count { opacity: 0.7; margin-left: 2px; }

        .fc-table { display: flex; flex-direction: column; }
        .fc-row { display: grid; gap: var(--space-3); padding: 10px 0; border-bottom: 1px solid var(--border-secondary); font-size: 13px; align-items: start; text-align: left; width: 100%; }
        .fc-row--head { position: sticky; top: 0; z-index: 2; background: var(--bg-elevated); border-bottom: 2px solid var(--border-primary); padding: 8px 0; }
        .fc-head-cell { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 13px; border-bottom: 2px solid; padding-bottom: 4px; min-width: 0; }
        .fc-head-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .fc-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .fc-row--button { cursor: pointer; }
        .fc-row--button:hover { background: var(--bg-hover); }
        .fc-row--overall .fc-overall { font-size: 22px; font-weight: 800; }
        .fc-key { color: var(--text-secondary); font-weight: 500; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .fc-key > span:first-child { display: inline-flex; align-items: center; gap: 4px; }
        .fc-key-note { font-size: 11px; color: var(--text-tertiary); font-weight: 400; display: inline-flex; align-items: center; gap: 3px; }
        .fc-row--diff .fc-key > span:first-child { color: var(--text-primary); }
        .fc-val { min-width: 0; border-left: 2px solid transparent; padding-left: 8px; display: flex; flex-direction: column; gap: 5px; }
        .fc-val--center { align-items: flex-start; }
        .fc-val--win { background: var(--bg-secondary); border-radius: var(--radius-sm); padding: 4px 8px; margin: -4px 0; }
        .fc-val--win .fc-val-text { font-weight: 700; }
        .fc-val-text { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; word-break: break-word; }
        .fc-trophy { flex-shrink: 0; }
        .fc-bar { height: 4px; border-radius: 2px; background: var(--bg-tertiary); overflow: hidden; }
        .fc-bar-fill { height: 100%; border-radius: 2px; transition: width var(--transition-base); }
        .fc-muted { color: var(--text-tertiary); font-weight: 400; }
        .fc-mobile-name { display: none; font-size: 11px; font-weight: 600; }

        .fc-group { margin-top: var(--space-2); }
        .fc-group-head { display: flex; align-items: center; gap: 8px; width: 100%; padding: 10px 0 6px; text-align: left; border-bottom: 1px solid var(--border-primary); }
        .fc-group-label { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
        .fc-group-hint { font-size: 12px; color: var(--text-tertiary); }
        .fc-group-wins { margin-left: auto; display: flex; gap: 8px; }
        .fc-group-win { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; font-weight: 700; }
        .fc-empty { padding: var(--space-6) 0; text-align: center; color: var(--text-tertiary); font-size: 13px; }

        .fc-quality-explain { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-3); padding: var(--space-3); margin: 4px 0 8px; background: var(--bg-secondary); border-radius: var(--radius-md); font-size: 12px; color: var(--text-secondary); }
        .fc-quality-explain-item { display: flex; flex-direction: column; gap: 4px; line-height: 1.5; }

        @media (max-width: 640px) {
          .fc-scoreboard { grid-template-columns: repeat(${Math.min(cols, 2)}, minmax(0, 1fr)) !important; }
          .fc-row { grid-template-columns: repeat(${cols}, minmax(0, 1fr)) !important; }
          .fc-row .fc-key { grid-column: 1 / -1; }
          .fc-row--head .fc-key { display: none; }
          .fc-mobile-name { display: ${cols > 2 ? 'block' : 'none'}; }
          .fc-group-hint { display: none; }
        }
      `}</style>
    </div>
  );
}
