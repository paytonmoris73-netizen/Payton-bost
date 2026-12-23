import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, TrendingUp, MessageSquare, Eye, ChevronRight, Zap, Shield, Users, Star } from 'lucide-react';
import { categories } from '../data/categories';
import { demoComparisons, demoProducts, demoPosts, formatNumber, getScoreColor } from '../data/demo-data';
import { useApp } from '../context/AppContext';
import * as Icons from 'lucide-react';

export function HomePage() {
  const navigate = useNavigate();
  const { state } = useApp();
  const [heroQuery, setHeroQuery] = useState('');

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    if (heroQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(heroQuery.trim())}`);
    }
  }

  const trendingComparisons = [...state.userComparisons, ...demoComparisons].slice(0, 4);
  const popularProducts = demoProducts.slice(0, 6);
  const recentPosts = demoPosts.slice(0, 3);

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-text">
            <h1 className="hero-title">Find what's actually worth choosing</h1>
            <p className="hero-subtitle">Discover, compare, and understand the quality of products, services, and experiences. Make decisions you feel confident about.</p>
          </div>
          <form className="hero-search" onSubmit={handleHeroSearch}>
            <div className="hero-search-box">
              <Search size={20} className="hero-search-icon" />
              <input
                type="text"
                className="hero-search-input"
                placeholder="What are you trying to find?"
                value={heroQuery}
                onChange={e => setHeroQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-md btn-primary hero-search-btn">
                Search
              </button>
            </div>
            <div className="hero-suggestions">
              <span className="hero-suggestions-label">Try:</span>
              {['Best gaming laptop under $1,200', 'Noise-canceling headphones', 'iPhone vs Galaxy'].map(s => (
                <button key={s} type="button" className="hero-suggestion" onClick={() => { setHeroQuery(s); navigate(`/explore?q=${encodeURIComponent(s)}`); }}>
                  {s}
                </button>
              ))}
            </div>
          </form>
          <div className="hero-stats">
            <div className="hero-stat">
              <Zap size={16} />
              <span><strong>18K+</strong> Products</span>
            </div>
            <div className="hero-stat">
              <Shield size={16} />
              <span><strong>5.9K</strong> Comparisons</span>
            </div>
            <div className="hero-stat">
              <Users size={16} />
              <span><strong>42K</strong> Community members</span>
            </div>
          </div>
        </div>
      </section>

      <div className="home-content container">
        {/* Categories */}
        <section className="home-section fade-in">
          <div className="section-header">
            <div>
              <h2 className="section-title">Browse Categories</h2>
              <p className="section-subtitle">Explore discoveries across every interest</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/explore')}>
              View all <ChevronRight size={14} />
            </button>
          </div>
          <div className="categories-grid">
            {categories.slice(0, 8).map(cat => {
              const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ size?: number }>>)[cat.icon] || Icons.Box;
              return (
                <button key={cat.id} className="category-card card card-interactive" onClick={() => navigate(`/explore?category=${cat.slug}`)}>
                  <div className="category-card-icon">
                    <IconComp size={22} />
                  </div>
                  <div className="category-card-info">
                    <div className="category-card-name">{cat.name}</div>
                    <div className="category-card-count">{formatNumber(cat.productCount)} products</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Trending Comparisons */}
        <section className="home-section fade-in fade-in-delay-1">
          <div className="section-header">
            <div>
              <h2 className="section-title">Trending Comparisons</h2>
              <p className="section-subtitle">The most discussed matchups right now</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/compare')}>
              See all <ChevronRight size={14} />
            </button>
          </div>
          <div className="comparisons-grid">
            {trendingComparisons.map(comp => {
              const totalVotes = comp.voteCountA + comp.voteCountB;
              const pctA = totalVotes > 0 ? Math.round((comp.voteCountA / totalVotes) * 100) : 50;
              return (
                <div key={comp.id} className="comparison-card card card-interactive" onClick={() => navigate(`/compare/${comp.id}`)}>
                  {comp.status === 'featured' && <div className="comparison-card-featured"><Star size={12} /> Featured</div>}
                  <div className="comparison-card-category badge badge--default">{comp.category}</div>
                  <h3 className="comparison-card-title">{comp.title}</h3>
                  <p className="comparison-card-desc line-clamp-2">{comp.description}</p>
                  <div className="comparison-card-vs">
                    <div className="comparison-card-side">
                      <span className="comparison-card-name truncate">{comp.items[0]?.product.name}</span>
                      <span className="comparison-card-pct">{pctA}%</span>
                    </div>
                    <span className="comparison-card-vs-label">VS</span>
                    <div className="comparison-card-side comparison-card-side--b">
                      <span className="comparison-card-pct">{100 - pctA}%</span>
                      <span className="comparison-card-name truncate">{comp.items[1]?.product.name}</span>
                    </div>
                  </div>
                  <div className="vote-bar">
                    <div className="vote-bar__a" style={{ width: `${pctA}%` }} />
                    <div className="vote-bar__b" style={{ width: `${100 - pctA}%` }} />
                  </div>
                  <div className="comparison-card-meta">
                    <span><TrendingUp size={13} /> {formatNumber(totalVotes)} votes</span>
                    <span><MessageSquare size={13} /> {comp.commentCount}</span>
                    <span><Eye size={13} /> {formatNumber(comp.viewCount)}</span>
                  </div>
                  <span className="demo-indicator">Demo data</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Popular Discoveries */}
        <section className="home-section fade-in fade-in-delay-2">
          <div className="section-header">
            <div>
              <h2 className="section-title">Popular Discoveries</h2>
              <p className="section-subtitle">Products people are exploring right now</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/explore')}>
              Explore <ChevronRight size={14} />
            </button>
          </div>
          <div className="products-grid">
            {popularProducts.map(prod => (
              <div key={prod.id} className="product-card card card-interactive" onClick={() => navigate(`/product/${prod.id}`)}>
                <div className="product-card-image">
                  <div className="product-card-placeholder">
                    <span>{prod.brand.charAt(0)}</span>
                  </div>
                </div>
                <div className="product-card-body">
                  <div className="product-card-brand">{prod.brand}</div>
                  <h3 className="product-card-name">{prod.name}</h3>
                  {prod.price && <div className="product-card-price">${prod.price.toLocaleString()}</div>}
                  <div className="product-card-score">
                    <div className="product-card-score-num" style={{ color: getScoreColor(prod.overallScore || 0) }}>
                      {prod.overallScore}
                    </div>
                    <div className="product-card-score-bar">
                      <div className="score-bar">
                        <div className="score-bar__fill" style={{ width: `${prod.overallScore}%`, background: getScoreColor(prod.overallScore || 0) }} />
                      </div>
                    </div>
                    <span className="product-card-reviews">{formatNumber(prod.reviewCount || 0)} reviews</span>
                  </div>
                  <span className="demo-indicator">Demo data</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Community Activity */}
        <section className="home-section fade-in fade-in-delay-3">
          <div className="section-header">
            <div>
              <h2 className="section-title">Community Activity</h2>
              <p className="section-subtitle">Join the conversation</p>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => navigate('/community')}>
              See all <ChevronRight size={14} />
            </button>
          </div>
          <div className="posts-list">
            {recentPosts.map(post => (
              <div key={post.id} className="post-card card card-interactive" onClick={() => navigate(`/community/${post.id}`)}>
                <div className="post-card-header">
                  <div className="avatar avatar-sm">{post.author.displayName.charAt(0)}</div>
                  <div>
                    <div className="post-card-author">{post.author.displayName}</div>
                    <div className="post-card-meta-line">
                      <span className="badge badge--default">{post.type}</span>
                      <span className="badge badge--default">{post.category}</span>
                    </div>
                  </div>
                </div>
                <h3 className="post-card-title">{post.title}</h3>
                <p className="post-card-body line-clamp-2">{post.body}</p>
                <div className="post-card-stats">
                  <span><TrendingUp size={13} /> {post.voteCount} votes</span>
                  <span><MessageSquare size={13} /> {post.commentCount} comments</span>
                  <span><Eye size={13} /> {formatNumber(post.viewCount)} views</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Personalized section placeholder */}
        <section className="home-section fade-in fade-in-delay-4">
          <div className="personalized-banner card">
            <div className="personalized-content">
              <h3>Personalized for You</h3>
              <p>Sign in to get recommendations based on your interests and activity.</p>
              <button className="btn btn-md btn-primary" onClick={() => navigate('/profile')}>Get Started</button>
            </div>
          </div>
        </section>
      </div>

      <style>{`
        .home { padding-bottom: var(--space-16); }
        .hero {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-16) var(--space-6) var(--space-12);
        }
        .hero-inner {
          max-width: 680px;
          margin: 0 auto;
          text-align: center;
        }
        .hero-title {
          font-size: 40px;
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.1;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }
        .hero-subtitle {
          font-size: 17px;
          color: var(--text-secondary);
          line-height: 1.6;
          margin-bottom: var(--space-8);
          max-width: 540px;
          margin-left: auto;
          margin-right: auto;
        }
        .hero-search { margin-bottom: var(--space-6); }
        .hero-search-box {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          background: var(--bg-primary);
          border: 2px solid var(--border-primary);
          border-radius: var(--radius-xl);
          padding: var(--space-2) var(--space-2) var(--space-2) var(--space-5);
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
        }
        .hero-search-box:focus-within {
          border-color: var(--brand-accent);
          box-shadow: 0 0 0 4px var(--brand-accent-soft);
        }
        .hero-search-icon { color: var(--text-tertiary); flex-shrink: 0; }
        .hero-search-input {
          flex: 1;
          border: none;
          background: transparent;
          padding: var(--space-2) 0;
          font-size: 16px;
          outline: none;
        }
        .hero-search-btn { border-radius: var(--radius-lg); padding: 10px 24px; }
        .hero-suggestions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          justify-content: center;
          flex-wrap: wrap;
          margin-top: var(--space-3);
        }
        .hero-suggestions-label {
          font-size: 12px;
          color: var(--text-tertiary);
        }
        .hero-suggestion {
          font-size: 12px;
          color: var(--text-link);
          padding: 2px 10px;
          background: var(--brand-accent-soft);
          border-radius: var(--radius-full);
          transition: background var(--transition-fast);
        }
        .hero-suggestion:hover { background: var(--bg-active); }
        .hero-stats {
          display: flex;
          gap: var(--space-8);
          justify-content: center;
          flex-wrap: wrap;
        }
        .hero-stat {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: 13px;
          color: var(--text-secondary);
        }
        .hero-stat strong { color: var(--text-primary); }
        .home-content { padding-top: var(--space-10); }
        .home-section { margin-bottom: var(--space-12); }

        /* Categories */
        .categories-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--space-3);
        }
        .category-card {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-4);
          text-align: left;
        }
        .category-card-icon {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-lg);
          background: var(--bg-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          flex-shrink: 0;
        }
        .category-card-name { font-size: 14px; font-weight: 600; }
        .category-card-count { font-size: 12px; color: var(--text-tertiary); }

        /* Comparisons */
        .comparisons-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: var(--space-4);
        }
        .comparison-card { padding: var(--space-5); position: relative; }
        .comparison-card-featured {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 600;
          color: var(--warning);
          margin-bottom: var(--space-2);
        }
        .comparison-card-category { margin-bottom: var(--space-2); }
        .comparison-card-title { font-size: 16px; font-weight: 700; margin-bottom: var(--space-2); letter-spacing: -0.01em; }
        .comparison-card-desc { font-size: 13px; color: var(--text-secondary); margin-bottom: var(--space-4); }
        .comparison-card-vs {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          margin-bottom: var(--space-3);
        }
        .comparison-card-side {
          flex: 1;
          display: flex;
          align-items: center;
          gap: var(--space-2);
          min-width: 0;
        }
        .comparison-card-side--b { justify-content: flex-end; }
        .comparison-card-name { font-size: 13px; font-weight: 500; }
        .comparison-card-pct { font-size: 14px; font-weight: 700; color: var(--brand-accent); flex-shrink: 0; }
        .comparison-card-side--b .comparison-card-pct { color: var(--score-excellent); }
        .comparison-card-vs-label {
          font-size: 11px;
          font-weight: 700;
          color: var(--text-tertiary);
          letter-spacing: 0.05em;
          flex-shrink: 0;
        }
        .comparison-card-meta {
          display: flex;
          gap: var(--space-4);
          margin-top: var(--space-3);
          font-size: 12px;
          color: var(--text-tertiary);
        }
        .comparison-card-meta span { display: flex; align-items: center; gap: 4px; }
        .comparison-card .demo-indicator { position: absolute; top: var(--space-3); right: var(--space-3); }

        /* Products */
        .products-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-4);
        }
        .product-card { overflow: hidden; }
        .product-card-image {
          height: 160px;
          background: var(--bg-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .product-card-placeholder {
          width: 60px;
          height: 60px;
          border-radius: var(--radius-lg);
          background: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: 700;
          color: var(--text-tertiary);
        }
        .product-card-body { padding: var(--space-4); }
        .product-card-brand { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 2px; }
        .product-card-name { font-size: 14px; font-weight: 600; margin-bottom: var(--space-1); line-height: 1.3; }
        .product-card-price { font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: var(--space-3); }
        .product-card-score { display: flex; align-items: center; gap: var(--space-2); margin-bottom: var(--space-2); }
        .product-card-score-num { font-size: 18px; font-weight: 800; min-width: 28px; }
        .product-card-score-bar { flex: 1; }
        .product-card-reviews { font-size: 11px; color: var(--text-tertiary); white-space: nowrap; }

        /* Posts */
        .posts-list { display: flex; flex-direction: column; gap: var(--space-3); }
        .post-card { padding: var(--space-5); }
        .post-card-header { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-3); }
        .post-card-author { font-size: 13px; font-weight: 600; }
        .post-card-meta-line { display: flex; gap: var(--space-2); margin-top: 2px; }
        .post-card-title { font-size: 15px; font-weight: 700; margin-bottom: var(--space-2); }
        .post-card-body { font-size: 13px; color: var(--text-secondary); margin-bottom: var(--space-3); }
        .post-card-stats {
          display: flex;
          gap: var(--space-5);
          font-size: 12px;
          color: var(--text-tertiary);
        }
        .post-card-stats span { display: flex; align-items: center; gap: 4px; }

        /* Personalized */
        .personalized-banner {
          padding: var(--space-10);
          text-align: center;
          background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
          border: 1px solid var(--border-primary);
        }
        .personalized-content h3 { font-size: 20px; font-weight: 700; margin-bottom: var(--space-2); }
        .personalized-content p { font-size: 14px; color: var(--text-secondary); margin-bottom: var(--space-5); }

        @media (max-width: 1024px) {
          .categories-grid { grid-template-columns: repeat(3, 1fr); }
          .products-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 768px) {
          .hero { padding: var(--space-10) var(--space-4) var(--space-8); }
          .hero-title { font-size: 28px; }
          .hero-subtitle { font-size: 15px; }
          .hero-stats { gap: var(--space-4); }
          .categories-grid { grid-template-columns: repeat(2, 1fr); }
          .comparisons-grid { grid-template-columns: 1fr; }
          .products-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) {
          .products-grid { grid-template-columns: 1fr; }
          .categories-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
