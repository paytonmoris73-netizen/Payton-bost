import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, Share2, GitCompareArrows, AlertCircle, CheckCircle, XCircle, Info, ChevronDown, ChevronUp, MessageSquare, Eye } from 'lucide-react';
import { getScoreColor, formatNumber } from '../data/demo-data';
import { categories } from '../data/categories';
import { useApp } from '../context/AppContext';
import { calculateWeightedScore, getScoreExplanation } from '../engine/quality';
import { useState, useMemo } from 'react';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, dispatch, isSaved } = useApp();
  const product = state.products.find(p => p.id === id);
  const [expandedScore, setExpandedScore] = useState<string | null>(null);

  if (!product) {
    return (
      <div className="empty-state" style={{ padding: '80px 24px' }}>
        <AlertCircle size={48} />
        <h3>Product not found</h3>
        <button className="btn btn-md btn-secondary" onClick={() => navigate('/explore')} style={{ marginTop: 16 }}>Back to Explore</button>
      </div>
    );
  }

  const category = categories.find(c => c.id === product.category);
  const criteria = category?.criteria || [];
  const saved = isSaved(product.id);

  const assessment = useMemo(() => {
    const a = calculateWeightedScore(product.qualityScores, criteria, product.category);
    a.productId = product.id;
    return a;
  }, [product.id]);

  const relatedComparisons = state.comparisons.filter(c =>
    c.items.some(i => i.productId === product.id)
  );

  function handleSave() {
    if (saved) {
      dispatch({ type: 'UNSAVE_ITEM', id: product!.id });
    } else {
      dispatch({ type: 'SAVE_ITEM', item: { id: product!.id, type: 'product', timestamp: new Date().toISOString() } });
    }
  }

  return (
    <div className="product-detail">
      <div className="product-detail-header">
        <div className="container">
          <button className="btn btn-sm btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div className="pd-top">
            <div className="pd-image">
              <div className="pd-placeholder">{product.brand.charAt(0)}</div>
            </div>
            <div className="pd-info">
              <div className="pd-brand-line">
                <span className="pd-brand">{product.brand}</span>
                <span className="badge badge--default">{category?.name || product.category}</span>
                {product.subcategory && <span className="badge badge--default">{product.subcategory}</span>}
                <span className="demo-indicator">Demo data</span>
              </div>
              <h1 className="pd-name">{product.name}</h1>
              <p className="pd-desc">{product.description}</p>
              {product.price && <div className="pd-price">${product.price.toLocaleString()}</div>}
              <div className="pd-score-row">
                <div className="pd-overall" style={{ color: getScoreColor(assessment.overallScore || 0) }}>
                  {assessment.overallScore ?? '—'}
                </div>
                <div>
                  <div className="pd-score-label">
                    Overall Score
                    {assessment.confidence !== 'high' && (
                      <span style={{ fontSize: 11, color: 'var(--warning)', marginLeft: 6 }}>
                        ({assessment.confidence} confidence)
                      </span>
                    )}
                  </div>
                  <div className="pd-reviews">{formatNumber(product.reviewCount || 0)} reviews · {product.communityRating}/5 community rating</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2 }}>
                    {Math.round(assessment.completeness)}% of quality dimensions assessed
                  </div>
                </div>
              </div>
              <div className="pd-actions">
                <button className="btn btn-md btn-primary" onClick={() => navigate('/compare/new')}>
                  <GitCompareArrows size={16} /> Compare
                </button>
                <button className={`btn btn-md ${saved ? 'btn-accent' : 'btn-secondary'}`} onClick={handleSave}>
                  {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? 'Saved' : 'Save'}
                </button>
                <button className="btn btn-md btn-secondary"><Share2 size={16} /> Share</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container pd-body">
        {/* Quality Scores with expandable explanations */}
        <section className="card pd-section">
          <h2 className="pd-section-title">Quality Analysis</h2>
          <div className="pd-quality-note">
            <Info size={14} /> All scores are demonstration data for illustration. Source: {product.sourceNote}
          </div>
          <div className="pd-scores">
            {assessment.scores.map(ws => {
              const isExpanded = expandedScore === ws.criterion;
              const criterion = criteria.find(c => c.label === ws.criterion) || { key: ws.criterion, label: ws.criterion };
              const explanation = getScoreExplanation(criterion, ws);
              return (
                <div key={ws.criterion}>
                  <div
                    className="pd-score-item"
                    onClick={() => setExpandedScore(isExpanded ? null : ws.criterion)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="pd-score-top">
                      <span className="pd-score-criterion">
                        {ws.criterion}
                        <span style={{ fontSize: 11, color: 'var(--text-tertiary)', marginLeft: 6 }}>
                          ({Math.round(ws.weight * 100)}% weight)
                        </span>
                        {isExpanded ? <ChevronUp size={12} style={{ marginLeft: 4 }} /> : <ChevronDown size={12} style={{ marginLeft: 4 }} />}
                      </span>
                      <span className="pd-score-value" style={{ color: getScoreColor(ws.score) }}>{ws.score}/{ws.maxScore}</span>
                    </div>
                    <div className="score-bar" style={{ height: 8 }}>
                      <div className="score-bar__fill" style={{ width: `${(ws.score / ws.maxScore) * 100}%`, background: getScoreColor(ws.score) }} />
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="pd-score-detail fade-in">
                      <div className="pd-explain-row"><strong>What is evaluated:</strong> {explanation.whatIsEvaluated}</div>
                      <div className="pd-explain-row"><strong>Methodology:</strong> {explanation.howCalculated}</div>
                      <div className="pd-explain-row"><strong>Evidence:</strong> {explanation.evidenceUsed.join('; ')}</div>
                      {explanation.unavailableInfo.length > 0 && (
                        <div className="pd-explain-row"><strong>Missing:</strong> {explanation.unavailableInfo.join(', ')}</div>
                      )}
                      <div className="pd-explain-row"><strong>Confidence:</strong> {explanation.confidenceLevel}</div>
                      {explanation.isEstimate && (
                        <div className="pd-explain-row" style={{ color: 'var(--warning)' }}>
                          <AlertCircle size={12} /> This is an estimated score, not based on verified testing.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {assessment.missingDimensions.length > 0 && (
            <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-tertiary)' }}>
              <strong>Not assessed:</strong> {assessment.missingDimensions.join(', ')}
            </div>
          )}
        </section>

        {/* Specifications */}
        <section className="card pd-section">
          <h2 className="pd-section-title">Specifications</h2>
          <div className="pd-specs">
            {Object.entries(product.specs).map(([key, val]) => (
              <div key={key} className="pd-spec-row">
                <span className="pd-spec-key">{key}</span>
                <span className="pd-spec-val">{val}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="pd-two-col">
          <section className="card pd-section">
            <h2 className="pd-section-title" style={{ color: 'var(--success)' }}>
              <CheckCircle size={18} /> Strengths
            </h2>
            <ul className="pd-list">
              {product.strengths.map(s => <li key={s}>{s}</li>)}
            </ul>
          </section>
          <section className="card pd-section">
            <h2 className="pd-section-title" style={{ color: 'var(--error)' }}>
              <XCircle size={18} /> Weaknesses
            </h2>
            <ul className="pd-list">
              {product.weaknesses.map(w => <li key={w}>{w}</li>)}
            </ul>
          </section>
        </div>

        <section className="card pd-section">
          <h2 className="pd-section-title">Key Features</h2>
          <div className="pd-features">
            {product.features.map(f => (
              <span key={f} className="badge badge--default" style={{ padding: '6px 14px', fontSize: 13 }}>{f}</span>
            ))}
          </div>
        </section>

        {/* Related Comparisons */}
        {relatedComparisons.length > 0 && (
          <section className="card pd-section">
            <h2 className="pd-section-title">
              <GitCompareArrows size={18} /> Comparisons Featuring This Product
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {relatedComparisons.map(c => (
                <Link
                  key={c.id}
                  to={`/compare/${c.id}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-secondary)', textDecoration: 'none', color: 'inherit' }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{c.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>
                      by {c.author.displayName} · {c.createdAt}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-tertiary)' }}>
                    <span><Eye size={12} /> {formatNumber(c.viewCount)}</span>
                    <span><MessageSquare size={12} /> {c.commentCount}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <style>{`
        .product-detail-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-5) 0 var(--space-8);
        }
        .pd-top { display: flex; gap: var(--space-8); }
        .pd-image {
          width: 320px; height: 320px; flex-shrink: 0;
          background: var(--bg-secondary); border-radius: var(--radius-lg);
          display: flex; align-items: center; justify-content: center;
        }
        .pd-placeholder {
          width: 100px; height: 100px; border-radius: var(--radius-xl);
          background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center;
          font-size: 40px; font-weight: 700; color: var(--text-tertiary);
        }
        .pd-info { flex: 1; min-width: 0; }
        .pd-brand-line { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
        .pd-brand { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); }
        .pd-name { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; margin-top: var(--space-2); }
        .pd-desc { font-size: 15px; color: var(--text-secondary); margin-top: var(--space-2); line-height: 1.6; }
        .pd-price { font-size: 24px; font-weight: 800; margin-top: var(--space-4); }
        .pd-score-row { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-4); }
        .pd-overall { font-size: 42px; font-weight: 800; }
        .pd-score-label { font-size: 13px; font-weight: 600; }
        .pd-reviews { font-size: 12px; color: var(--text-tertiary); }
        .pd-actions { display: flex; gap: var(--space-2); margin-top: var(--space-5); flex-wrap: wrap; }
        .pd-body { padding: var(--space-6) var(--space-6) var(--space-16); display: flex; flex-direction: column; gap: var(--space-5); }
        .pd-section { padding: var(--space-5); }
        .pd-section-title { font-size: 16px; font-weight: 700; margin-bottom: var(--space-4); display: flex; align-items: center; gap: 8px; }
        .pd-quality-note { font-size: 12px; color: var(--text-tertiary); display: flex; align-items: center; gap: 6px; margin-bottom: var(--space-4); }
        .pd-scores { display: flex; flex-direction: column; gap: var(--space-4); }
        .pd-score-item {}
        .pd-score-top { display: flex; justify-content: space-between; margin-bottom: var(--space-2); }
        .pd-score-criterion { font-size: 13px; font-weight: 500; display: flex; align-items: center; }
        .pd-score-value { font-size: 14px; font-weight: 700; }
        .pd-score-detail {
          padding: var(--space-3) var(--space-4); margin-top: var(--space-2); margin-bottom: var(--space-2);
          background: var(--bg-secondary); border-radius: var(--radius-md); font-size: 12px;
        }
        .pd-explain-row { padding: 3px 0; color: var(--text-secondary); display: flex; gap: 6px; align-items: flex-start; }
        .pd-explain-row strong { color: var(--text-primary); white-space: nowrap; }
        .pd-specs {}
        .pd-spec-row {
          display: flex; justify-content: space-between; padding: var(--space-3) 0;
          border-bottom: 1px solid var(--border-secondary); font-size: 14px;
        }
        .pd-spec-row:last-child { border-bottom: none; }
        .pd-spec-key { color: var(--text-secondary); }
        .pd-spec-val { font-weight: 500; text-align: right; }
        .pd-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
        .pd-list { list-style: none; display: flex; flex-direction: column; gap: var(--space-2); }
        .pd-list li { font-size: 14px; color: var(--text-secondary); padding-left: 8px; }
        .pd-features { display: flex; flex-wrap: wrap; gap: var(--space-2); }
        @media (max-width: 768px) {
          .pd-top { flex-direction: column; }
          .pd-image { width: 100%; height: 200px; }
          .pd-name { font-size: 22px; }
          .pd-two-col { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
