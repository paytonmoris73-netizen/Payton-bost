import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, MapPin, Calendar, ExternalLink, GitCompareArrows, MessageSquare, Bookmark, Award } from 'lucide-react';
import { demoUsers, demoComparisons, demoPosts, demoCollections, formatNumber, formatDate } from '../data/demo-data';

export function ProfilePage() {
  const navigate = useNavigate();
  const user = demoUsers[5]; // "current user"
  const [activeTab, setActiveTab] = useState('comparisons');

  const userComparisons = demoComparisons.slice(0, 2);
  const userPosts = demoPosts.slice(0, 2);
  const userCollections = demoCollections.filter(c => c.owner.id === user.id);

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="container">
          <div className="profile-header-content">
            <div className="avatar avatar-xl profile-avatar">{user.displayName.charAt(0)}</div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h1 className="profile-name">{user.displayName}</h1>
                <button className="btn btn-sm btn-secondary"><Settings size={14} /> Edit Profile</button>
              </div>
              <div className="profile-username">@{user.username}</div>
              {user.bio && <p className="profile-bio">{user.bio}</p>}
              <div className="profile-meta">
                <span><Calendar size={14} /> Joined {formatDate(user.joinedAt)}</span>
              </div>
              <div className="profile-stats">
                <div className="profile-stat">
                  <span className="profile-stat-num">{formatNumber(user.followers)}</span>
                  <span className="profile-stat-label">Followers</span>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat-num">{formatNumber(user.following)}</span>
                  <span className="profile-stat-label">Following</span>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat-num">{user.comparisons}</span>
                  <span className="profile-stat-label">Comparisons</span>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat-num">{user.reputation}</span>
                  <span className="profile-stat-label">Reputation</span>
                </div>
              </div>
              {user.badges.length > 0 && (
                <div className="profile-badges">
                  {user.badges.map(b => <span key={b} className="badge badge--accent"><Award size={12} /> {b}</span>)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container profile-body">
        <div className="tabs">
          {['comparisons', 'posts', 'collections', 'activity'].map(tab => (
            <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="profile-tab-content">
          {activeTab === 'comparisons' && (
            <div className="profile-comparisons">
              {userComparisons.length === 0 ? (
                <div className="empty-state">
                  <GitCompareArrows size={48} />
                  <h3>No comparisons yet</h3>
                  <p>Create your first comparison to help others decide.</p>
                </div>
              ) : userComparisons.map(comp => (
                <div key={comp.id} className="card card-interactive" style={{ padding: 'var(--space-4)', marginBottom: 'var(--space-3)' }} onClick={() => navigate(`/compare/${comp.id}`)}>
                  <span className="badge badge--default">{comp.category}</span>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: '8px 0 4px' }}>{comp.title}</h3>
                  <p className="line-clamp-2" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{comp.description}</p>
                  <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 12, color: 'var(--text-tertiary)' }}>
                    <span>{formatNumber(comp.voteCountA + comp.voteCountB)} votes</span>
                    <span>{comp.commentCount} comments</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'posts' && (
            <div className="profile-posts">
              {userPosts.map(post => (
                <div key={post.id} className="card card-interactive" style={{ padding: 'var(--space-4)', marginBottom: 'var(--space-3)' }} onClick={() => navigate(`/community/${post.id}`)}>
                  <span className="badge badge--default">{post.type}</span>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: '8px 0 4px' }}>{post.title}</h3>
                  <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 12, color: 'var(--text-tertiary)' }}>
                    <span>{post.voteCount} votes</span>
                    <span>{post.commentCount} comments</span>
                    <span>{formatDate(post.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'collections' && (
            <div className="profile-collections">
              {userCollections.length === 0 ? (
                <div className="empty-state">
                  <Bookmark size={48} />
                  <h3>No collections yet</h3>
                  <p>Start saving products and comparisons to organize your discoveries.</p>
                </div>
              ) : userCollections.map(col => (
                <div key={col.id} className="card card-interactive" style={{ padding: 'var(--space-4)', marginBottom: 'var(--space-3)' }} onClick={() => navigate(`/collections/${col.id}`)}>
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>{col.name}</h3>
                  {col.description && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{col.description}</p>}
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 8 }}>{col.items.length} items</div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="empty-state">
              <MessageSquare size={48} />
              <h3>Activity feed coming soon</h3>
              <p>Your recent activity will appear here.</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .profile-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-8) 0 var(--space-6);
        }
        .profile-header-content { display: flex; gap: var(--space-6); }
        .profile-avatar { background: var(--brand-accent); color: white; }
        .profile-info { flex: 1; min-width: 0; }
        .profile-name-row { display: flex; align-items: center; gap: var(--space-3); }
        .profile-name { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
        .profile-username { font-size: 14px; color: var(--text-tertiary); margin-top: 2px; }
        .profile-bio { font-size: 14px; color: var(--text-secondary); margin-top: var(--space-2); }
        .profile-meta { display: flex; gap: var(--space-4); margin-top: var(--space-3); font-size: 13px; color: var(--text-tertiary); }
        .profile-meta span { display: flex; align-items: center; gap: 4px; }
        .profile-stats { display: flex; gap: var(--space-6); margin-top: var(--space-4); }
        .profile-stat { display: flex; flex-direction: column; }
        .profile-stat-num { font-size: 18px; font-weight: 700; }
        .profile-stat-label { font-size: 12px; color: var(--text-tertiary); }
        .profile-badges { display: flex; gap: var(--space-2); margin-top: var(--space-3); }
        .profile-body { padding-top: 0; padding-bottom: var(--space-16); }
        .profile-tab-content { padding-top: var(--space-5); }
        @media (max-width: 768px) {
          .profile-header-content { flex-direction: column; align-items: center; text-align: center; }
          .profile-name-row { flex-direction: column; }
          .profile-stats { justify-content: center; }
          .profile-badges { justify-content: center; }
        }
      `}</style>
    </div>
  );
}
