import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Grid3X3, List, X } from 'lucide-react';
import { categories } from '../data/categories';
import { demoProducts, formatNumber, getScoreColor } from '../data/demo-data';
import * as Icons from 'lucide-react';

type SortOption = 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'rating';

export function ExplorePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sort, setSort] = useState<SortOption>('popular');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let results = [...demoProducts];
    if (query) {
      const q = query.toLowerCase();
      results = results.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }
    if (selectedCategory) {
      results = results.filter(p => p.category === selectedCategory);
    }
    results = results.filter(p => !p.price || (p.price >= priceRange[0] && p.price <= priceRange[1]));
    switch (sort) {
      case 'price-asc': results.sort((a, b) => (a.price || 0) - (b.price || 0)); break;
      case 'price-desc': results.sort((a, b) => (b.price || 0) - (a.price || 0)); break;
      case 'rating': results.sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0)); break;
      default: results.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    }
    return results;
  }, [query, selectedCategory, sort, priceRange]);

  function handleCategoryClick(slug: string) {
    const next = selectedCategory === slug ? '' : slug;
    setSelectedCategory(next);
    const params = new URLSearchParams(searchParams);
    if (next) params.set('category', next); else params.delete('category');
    setSearchParams(params);
  }

  return (
    <div className="explore">
      <div className="explore-header">
        <div className="container">
          <h1 className="explore-title">Explore</h1>
          <p className="explore-subtitle">Discover products, compare options, and find what's best for you</p>
          <div className="explore-search-row">
            <div className="explore-search-box">
              <Search size={18} className="explore-search-icon" />
              <input
                type="text"
                className="explore-search-input"
                placeholder="Search products, brands, categories..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              {query && <button className="btn-icon" onClick={() => setQuery('')}><X size={16} /></button>}
            </div>
            <button className="btn btn-sm btn-secondary explore-filter-btn" onClick={() => setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={16} /> Filters
            </button>
          </div>
        </div>
      </div>

      <div className="explore-body container">
        {/* Category pills */}
        <div className="explore-categories">
          {categories.map(cat => {
            const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ size?: number }>>)[cat.icon] || Icons.Box;
            return (
              <button
                key={cat.id}
                className={`explore-cat-pill ${selectedCategory === cat.id ? 'explore-cat-pill--active' : ''}`}
                onClick={() => handleCategoryClick(cat.id)}
              >
                <IconComp size={14} />
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Filters panel */}
        {filtersOpen && (
          <div className="explore-filters card">
            <div className="explore-filter-group">
              <label className="explore-filter-label">Sort by</label>
              <select className="input" value={sort} onChange={e => setSort(e.target.value as SortOption)}>
                <option value="popular">Most Popular</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
            <div className="explore-filter-group">
              <label className="explore-filter-label">Price range: ${priceRange[0]} - ${priceRange[1]}</label>
              <input type="range" min="0" max="5000" step="50" value={priceRange[1]} onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])} />
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="explore-toolbar">
          <span className="explore-count">{filteredProducts.length} results</span>
          <div className="explore-view-toggle">
            <button className={`btn-icon ${viewMode === 'grid' ? 'btn-icon--active' : ''}`} onClick={() => setViewMode('grid')}><Grid3X3 size={18} /></button>
            <button className={`btn-icon ${viewMode === 'list' ? 'btn-icon--active' : ''}`} onClick={() => setViewMode('list')}><List size={18} /></button>
          </div>
        </div>

        {/* Results */}
        {filteredProducts.length === 0 ? (
          <div className="empty-state">
            <Search size={48} />
            <h3>No results found</h3>
            <p>Try adjusting your search or filters to find what you're looking for.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="explore-grid">
            {filteredProducts.map(prod => (
              <div key={prod.id} className="product-card card card-interactive" onClick={() => navigate(`/product/${prod.id}`)}>
                <div className="product-card-image">
                  <div className="product-card-placeholder"><span>{prod.brand.charAt(0)}</span></div>
                </div>
                <div className="product-card-body">
                  <div className="product-card-brand">{prod.brand}</div>
                  <h3 className="product-card-name">{prod.name}</h3>
                  {prod.price && <div className="product-card-price">${prod.price.toLocaleString()}</div>}
                  <div className="product-card-score">
                    <div className="product-card-score-num" style={{ color: getScoreColor(prod.overallScore || 0) }}>{prod.overallScore}</div>
                    <div className="product-card-score-bar">
                      <div className="score-bar"><div className="score-bar__fill" style={{ width: `${prod.overallScore}%`, background: getScoreColor(prod.overallScore || 0) }} /></div>
                    </div>
                  </div>
                  <span className="demo-indicator">Demo data</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="explore-list">
            {filteredProducts.map(prod => (
              <div key={prod.id} className="explore-list-item card card-interactive" onClick={() => navigate(`/product/${prod.id}`)}>
                <div className="explore-list-image">
                  <div className="product-card-placeholder"><span>{prod.brand.charAt(0)}</span></div>
                </div>
                <div className="explore-list-info">
                  <div className="product-card-brand">{prod.brand}</div>
                  <h3 className="product-card-name">{prod.name}</h3>
                  <p className="explore-list-desc line-clamp-2">{prod.description}</p>
                </div>
                <div className="explore-list-right">
                  {prod.price && <div className="product-card-price">${prod.price.toLocaleString()}</div>}
                  <div className="product-card-score-num" style={{ color: getScoreColor(prod.overallScore || 0), fontSize: 24 }}>{prod.overallScore}</div>
                  <span className="demo-indicator">Demo</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .explore-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-8) 0 var(--space-6);
        }
        .explore-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
        .explore-subtitle { font-size: 14px; color: var(--text-secondary); margin-top: var(--space-1); margin-bottom: var(--space-5); }
        .explore-search-row { display: flex; gap: var(--space-3); }
        .explore-search-box {
          flex: 1;
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: var(--bg-secondary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg);
          padding: 0 var(--space-3);
        }
        .explore-search-box:focus-within { border-color: var(--brand-accent); }
        .explore-search-icon { color: var(--text-tertiary); flex-shrink: 0; }
        .explore-search-input { flex: 1; border: none; background: transparent; padding: 10px 0; font-size: 14px; outline: none; }
        .explore-filter-btn { flex-shrink: 0; }
        .explore-body { padding-top: var(--space-5); padding-bottom: var(--space-16); }
        .explore-categories {
          display: flex;
          gap: var(--space-2);
          overflow-x: auto;
          padding-bottom: var(--space-4);
          scrollbar-width: none;
        }
        .explore-categories::-webkit-scrollbar { display: none; }
        .explore-cat-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--bg-primary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-full);
          white-space: nowrap;
          transition: all var(--transition-fast);
        }
        .explore-cat-pill:hover { border-color: var(--border-strong); }
        .explore-cat-pill--active {
          background: var(--brand-primary);
          color: var(--text-inverse);
          border-color: var(--brand-primary);
        }
        .explore-filters {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-4);
          margin-bottom: var(--space-4);
        }
        .explore-filter-group { flex: 1; }
        .explore-filter-label { font-size: 12px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: var(--space-2); }
        .explore-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: var(--space-4);
        }
        .explore-count { font-size: 13px; color: var(--text-tertiary); }
        .explore-view-toggle { display: flex; gap: 2px; }
        .btn-icon--active { background: var(--bg-active); color: var(--text-primary); }
        .explore-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-4);
        }
        .explore-list { display: flex; flex-direction: column; gap: var(--space-3); }
        .explore-list-item {
          display: flex;
          gap: var(--space-4);
          padding: var(--space-4);
        }
        .explore-list-image {
          width: 100px;
          height: 100px;
          background: var(--bg-secondary);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .explore-list-info { flex: 1; min-width: 0; }
        .explore-list-desc { font-size: 13px; color: var(--text-secondary); margin-top: var(--space-1); }
        .explore-list-right { display: flex; flex-direction: column; align-items: flex-end; gap: var(--space-2); flex-shrink: 0; }
        @media (max-width: 1024px) { .explore-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) {
          .explore-header { padding: var(--space-5) 0 var(--space-4); }
          .explore-title { font-size: 22px; }
          .explore-filters { flex-direction: column; }
        }
        @media (max-width: 480px) { .explore-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
