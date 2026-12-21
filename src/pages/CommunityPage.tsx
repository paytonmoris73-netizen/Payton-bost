import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, MessageSquare, Eye, Filter } from 'lucide-react';
import { demoPosts, formatNumber, formatDate } from '../data/demo-data';

export function CommunityPage() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<string>('all');

  const filteredPosts = activeFilter === 'all' ? demoPosts : demoPosts.filter(p => p.type === activeFilter);

  return (
    <div className="community-page">
      <div className="community-header">
        <div className="container">
          <div className="community-header-row">
            <div>
              <h1 className="community-title">Community</h1>
              <p className="community-subtitle">Ask questions, share discoveries, and help others decide</p>
            </div>
            <button className="btn btn-md btn-primary" onClick={() => navigate('/community/new')}>
              <Plus size={16} /> New Post
            </button>
          </div>
        </div>
      </div>

      <div className="community-body container">
        <div className="community-filters">
          {['all', 'question', 'discussion', 'comparison', 'recommendation'].map(f => (
            <button key={f} className={`community-filter ${activeFilter === f ? 'community-filter--active' : ''}`} onClick={() => setActiveFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}{f === 'all' ? '' : 's'}
            </button>
          ))}
        </div>

        <div className="community-posts">
          {filteredPosts.length === 0 ? (
            <div className="empty-state">
              <Filter size={48} />
              <h3>No posts found</h3>
              <p>Be the first to start a discussion in this category.</p>
            </div>
          ) : filteredPosts.map(post => (
            <div key={post.id} className="community-post card card-interactive" onClick={() => navigate(`/community/${post.id}`)}>
              <div className="community-post-votes">
                <button className="btn-icon"><TrendingUp size={16} /></button>
                <span className="community-post-vote-count">{post.voteCount}</span>
              </div>
              <div className="community-post-content">
                <div className="community-post-badges">
                  <span className={`badge ${post.type === 'question' ? 'badge--accent' : post.type === 'comparison' ? 'badge--success' : 'badge--default'}`}>
                    {post.type}
                  </span>
                  <span className="badge badge--default">{post.category}</span>
                  {post.tags.slice(0, 2).map(t => <span key={t} className="badge badge--default">{t}</span>)}
                </div>
                <h3 className="community-post-title">{post.title}</h3>
                <p className="community-post-body line-clamp-2">{post.body}</p>
                <div className="community-post-footer">
                  <div className="community-post-author">
                    <div className="avatar avatar-sm">{post.author.displayName.charAt(0)}</div>
                    <span>{post.author.displayName}</span>
                  </div>
                  <div className="community-post-stats">
                    <span><MessageSquare size={13} /> {post.commentCount}</span>
                    <span><Eye size={13} /> {formatNumber(post.viewCount)}</span>
                    <span>{formatDate(post.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .community-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-8) 0 var(--space-6);
        }
        .community-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
        .community-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; }
        .community-subtitle { font-size: 14px; color: var(--text-secondary); margin-top: var(--space-1); }
        .community-body { padding-top: var(--space-5); padding-bottom: var(--space-16); }
        .community-filters {
          display: flex; gap: var(--space-2); margin-bottom: var(--space-5);
          overflow-x: auto; scrollbar-width: none;
        }
        .community-filters::-webkit-scrollbar { display: none; }
        .community-filter {
          padding: 6px 16px; font-size: 13px; font-weight: 500; border-radius: var(--radius-full);
          color: var(--text-secondary); background: var(--bg-primary); border: 1px solid var(--border-primary);
          white-space: nowrap; transition: all var(--transition-fast);
        }
        .community-filter:hover { border-color: var(--border-strong); }
        .community-filter--active { background: var(--brand-primary); color: var(--text-inverse); border-color: var(--brand-primary); }
        .community-posts { display: flex; flex-direction: column; gap: var(--space-3); }
        .community-post { display: flex; gap: var(--space-4); padding: var(--space-5); }
        .community-post-votes {
          display: flex; flex-direction: column; align-items: center; gap: 2px; flex-shrink: 0; min-width: 48px;
        }
        .community-post-vote-count { font-size: 15px; font-weight: 700; }
        .community-post-content { flex: 1; min-width: 0; }
        .community-post-badges { display: flex; gap: var(--space-2); flex-wrap: wrap; margin-bottom: var(--space-2); }
        .community-post-title { font-size: 16px; font-weight: 700; margin-bottom: var(--space-2); }
        .community-post-body { font-size: 13px; color: var(--text-secondary); margin-bottom: var(--space-3); }
        .community-post-footer { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); }
        .community-post-author { display: flex; align-items: center; gap: var(--space-2); font-size: 13px; color: var(--text-secondary); }
        .community-post-stats { display: flex; gap: var(--space-4); font-size: 12px; color: var(--text-tertiary); }
        .community-post-stats span { display: flex; align-items: center; gap: 4px; }
        @media (max-width: 768px) {
          .community-header-row { flex-direction: column; }
          .community-post-votes { display: none; }
          .community-post-footer { flex-direction: column; align-items: flex-start; gap: var(--space-2); }
        }
      `}</style>
    </div>
  );
}
