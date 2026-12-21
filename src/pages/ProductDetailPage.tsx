import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bookmark, Share2, GitCompareArrows, AlertCircle, CheckCircle, XCircle, Star, Info } from 'lucide-react';
import { demoProducts, getScoreColor, formatNumber } from '../data/demo-data';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const product = demoProducts.find(p => p.id === id);

  if (!product) {
    return (
      <div className="empty-state" style={{ padding: '80px 24px' }}>
        <AlertCircle size={48} />
        <h3>Product not found</h3>
        <button className="btn btn-md btn-secondary" onClick={() => navigate('/explore')} style={{ marginTop: 16 }}>Back to Explore</button>
      </div>
    );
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
                <span className="badge badge--default">{product.category}</span>
                <span className="demo-indicator">Demo data</span>
              </div>
              <h1 className="pd-name">{product.name}</h1>
              <p className="pd-desc">{product.description}</p>
              {product.price && <div className="pd-price">${product.price.toLocaleString()}</div>}
              <div className="pd-score-row">
                <div className="pd-overall" style={{ color: getScoreColor(product.overallScore || 0) }}>{product.overallScore}</div>
                <div>
                  <div className="pd-score-label">Overall Score</div>
                  <div className="pd-reviews">{formatNumber(product.reviewCount || 0)} reviews · {product.communityRating}/5 community rating</div>
                </div>
              </div>
              <div className="pd-actions">
                <button className="btn btn-md btn-primary" onClick={() => navigate('/compare/new')}>
                  <GitCompareArrows size={16} /> Compare
                </button>
                <button className="btn btn-md btn-secondary"><Bookmark size={16} /> Save</button>
                <button className="btn btn-md btn-secondary"><Share2 size={16} /> Share</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container pd-body">
        {/* Quality Scores */}
        <section className="card pd-section">
          <h2 className="pd-section-title">Quality Analysis</h2>
          <div className="pd-quality-note">
            <Info size={14} /> All scores are demonstration data for illustration. Source: {product.sourceNote}
          </div>
          <div className="pd-scores">
            {product.qualityScores.map(qs => (
              <div key={qs.criterion} className="pd-score-item">
                <div className="pd-score-top">
                  <span className="pd-score-criterion">{qs.criterion}</span>
                  <span className="pd-score-value" style={{ color: getScoreColor(qs.score) }}>{qs.score}/{qs.maxScore}</span>
                </div>
                <div className="score-bar" style={{ height: 8 }}>
                  <div className="score-bar__fill" style={{ width: `${(qs.score / qs.maxScore) * 100}%`, background: getScoreColor(qs.score) }} />
                </div>
                {qs.explanation && <div className="pd-score-explain">{qs.explanation}</div>}
              </div>
            ))}
          </div>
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
          {/* Strengths */}
          <section className="card pd-section">
            <h2 className="pd-section-title" style={{ color: 'var(--success)' }}>
              <CheckCircle size={18} /> Strengths
            </h2>
            <ul className="pd-list">
              {product.strengths.map(s => <li key={s}>{s}</li>)}
            </ul>
          </section>

          {/* Weaknesses */}
          <section className="card pd-section">
            <h2 className="pd-section-title" style={{ color: 'var(--error)' }}>
              <XCircle size={18} /> Weaknesses
            </h2>
            <ul className="pd-list">
              {product.weaknesses.map(w => <li key={w}>{w}</li>)}
            </ul>
          </section>
        </div>

        {/* Features */}
        <section className="card pd-section">
          <h2 className="pd-section-title">Key Features</h2>
          <div className="pd-features">
            {product.features.map(f => (
              <span key={f} className="badge badge--default" style={{ padding: '6px 14px', fontSize: 13 }}>{f}</span>
            ))}
          </div>
        </section>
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
        .pd-brand-line { display: flex; align-items: center; gap: var(--space-2); }
        .pd-brand { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); }
        .pd-name { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; margin-top: var(--space-2); }
        .pd-desc { font-size: 15px; color: var(--text-secondary); margin-top: var(--space-2); line-height: 1.6; }
        .pd-price { font-size: 24px; font-weight: 800; margin-top: var(--space-4); }
        .pd-score-row { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-4); }
        .pd-overall { font-size: 42px; font-weight: 800; }
        .pd-score-label { font-size: 13px; font-weight: 600; }
        .pd-reviews { font-size: 12px; color: var(--text-tertiary); }
        .pd-actions { display: flex; gap: var(--space-2); margin-top: var(--space-5); }
        .pd-body { padding: var(--space-6) var(--space-6) var(--space-16); display: flex; flex-direction: column; gap: var(--space-5); }
        .pd-section { padding: var(--space-5); }
        .pd-section-title { font-size: 16px; font-weight: 700; margin-bottom: var(--space-4); display: flex; align-items: center; gap: 8px; }
        .pd-quality-note { font-size: 12px; color: var(--text-tertiary); display: flex; align-items: center; gap: 6px; margin-bottom: var(--space-4); }
        .pd-scores { display: flex; flex-direction: column; gap: var(--space-4); }
        .pd-score-item {}
        .pd-score-top { display: flex; justify-content: space-between; margin-bottom: var(--space-2); }
        .pd-score-criterion { font-size: 13px; font-weight: 500; }
        .pd-score-value { font-size: 14px; font-weight: 700; }
        .pd-score-explain { font-size: 11px; color: var(--text-tertiary); margin-top: 4px; }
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
