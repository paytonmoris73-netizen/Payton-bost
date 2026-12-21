import { useNavigate } from 'react-router-dom';
import { Plus, Lock, Globe, Layers } from 'lucide-react';
import { demoCollections, demoProducts, demoComparisons } from '../data/demo-data';

export function CollectionsPage() {
  const navigate = useNavigate();

  function getItemCount(col: typeof demoCollections[0]) {
    return col.items.length;
  }

  return (
    <div className="collections-page">
      <div className="collections-header">
        <div className="container">
          <div className="collections-header-row">
            <div>
              <h1 className="collections-title">Collections</h1>
              <p className="collections-subtitle">Organize your discoveries and comparisons</p>
            </div>
            <button className="btn btn-md btn-primary" onClick={() => navigate('/collections/new')}>
              <Plus size={16} /> New Collection
            </button>
          </div>
        </div>
      </div>

      <div className="collections-body container">
        {demoCollections.length === 0 ? (
          <div className="empty-state">
            <Layers size={48} />
            <h3>No collections yet</h3>
            <p>Create your first collection to start organizing your discoveries.</p>
            <button className="btn btn-md btn-primary" style={{ marginTop: 16 }}>Create Collection</button>
          </div>
        ) : (
          <div className="collections-grid">
            {demoCollections.map(col => (
              <div key={col.id} className="collection-card card card-interactive" onClick={() => navigate(`/collections/${col.id}`)}>
                <div className="collection-card-cover">
                  <div className="collection-card-cover-grid">
                    {col.items.slice(0, 4).map((item, i) => {
                      const product = demoProducts.find(p => p.id === item.itemId);
                      return (
                        <div key={i} className="collection-card-thumb">
                          {product ? product.brand.charAt(0) : '?'}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="collection-card-body">
                  <div className="collection-card-top">
                    <h3 className="collection-card-name">{col.name}</h3>
                    {col.isPublic ? <Globe size={14} style={{ color: 'var(--text-tertiary)' }} /> : <Lock size={14} style={{ color: 'var(--text-tertiary)' }} />}
                  </div>
                  {col.description && <p className="collection-card-desc line-clamp-2">{col.description}</p>}
                  <div className="collection-card-meta">
                    <span>{getItemCount(col)} items</span>
                    <span className="collection-card-sep">·</span>
                    <span>{col.owner.displayName}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .collections-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-8) 0 var(--space-6);
        }
        .collections-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
        .collections-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
        .collections-subtitle { font-size: 14px; color: var(--text-secondary); margin-top: var(--space-1); }
        .collections-body { padding-top: var(--space-6); padding-bottom: var(--space-16); }
        .collections-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); }
        .collection-card { overflow: hidden; }
        .collection-card-cover {
          height: 140px;
          background: var(--bg-secondary);
          padding: var(--space-3);
        }
        .collection-card-cover-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-2);
          height: 100%;
        }
        .collection-card-thumb {
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          font-weight: 700;
          color: var(--text-tertiary);
        }
        .collection-card-body { padding: var(--space-4); }
        .collection-card-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
        .collection-card-name { font-size: 15px; font-weight: 700; }
        .collection-card-desc { font-size: 13px; color: var(--text-secondary); margin-top: var(--space-1); }
        .collection-card-meta {
          display: flex; align-items: center; gap: var(--space-2);
          font-size: 12px; color: var(--text-tertiary); margin-top: var(--space-2);
        }
        .collection-card-sep { color: var(--border-strong); }
        @media (max-width: 1024px) { .collections-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) {
          .collections-header-row { flex-direction: column; }
          .collections-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
