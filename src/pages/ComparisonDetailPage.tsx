import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ThumbsUp, ThumbsDown, MessageSquare, Share2, Bookmark, Eye, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { demoComparisons, demoComments, formatNumber, getScoreColor } from '../data/demo-data';
import { useState } from 'react';

export function ComparisonDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const comp = demoComparisons.find(c => c.id === id);
  const [userVote, setUserVote] = useState<'a' | 'b' | null>(null);
  const [commentText, setCommentText] = useState('');

  if (!comp) {
    return (
      <div className="empty-state" style={{ padding: '80px 24px' }}>
        <AlertCircle size={48} />
        <h3>Comparison not found</h3>
        <p>This comparison may have been removed.</p>
        <button className="btn btn-md btn-secondary" onClick={() => navigate('/compare')} style={{ marginTop: 16 }}>Back to Comparisons</button>
      </div>
    );
  }

  const itemA = comp.items[0];
  const itemB = comp.items[1];
  const totalVotes = comp.voteCountA + comp.voteCountB + (userVote ? 1 : 0);
  const votesA = comp.voteCountA + (userVote === 'a' ? 1 : 0);
  const votesB = comp.voteCountB + (userVote === 'b' ? 1 : 0);
  const pctA = totalVotes > 0 ? Math.round((votesA / totalVotes) * 100) : 50;

  return (
    <div className="comp-detail">
      <div className="comp-detail-header">
        <div className="container">
          <button className="btn btn-sm btn-ghost" onClick={() => navigate('/compare')} style={{ marginBottom: 16 }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div className="comp-detail-top">
            <div>
              <span className="badge badge--default">{comp.category}</span>
              <span className="demo-indicator" style={{ marginLeft: 8 }}>Demo data</span>
              <h1 className="comp-detail-title">{comp.title}</h1>
              <p className="comp-detail-desc">{comp.description}</p>
              <div className="comp-detail-meta">
                <div className="avatar avatar-sm">{comp.author.displayName.charAt(0)}</div>
                <span>{comp.author.displayName}</span>
                <span className="comp-detail-meta-sep">·</span>
                <span>{comp.createdAt}</span>
                <span className="comp-detail-meta-sep">·</span>
                <span><Eye size={13} /> {formatNumber(comp.viewCount)} views</span>
              </div>
            </div>
            <div className="comp-detail-actions">
              <button className="btn btn-sm btn-secondary"><Share2 size={14} /> Share</button>
              <button className="btn btn-sm btn-secondary"><Bookmark size={14} /> Save</button>
            </div>
          </div>
        </div>
      </div>

      <div className="container comp-detail-body">
        {/* Vote section */}
        <section className="comp-vote-section card">
          <h2 className="comp-vote-heading">Which would you choose?</h2>
          <div className="comp-vote-options">
            <button className={`comp-vote-btn ${userVote === 'a' ? 'comp-vote-btn--selected' : ''}`} onClick={() => setUserVote(userVote === 'a' ? null : 'a')}>
              <div className="comp-vote-btn-name">{itemA?.product.name}</div>
              <div className="comp-vote-btn-brand">{itemA?.product.brand}</div>
              {userVote === 'a' && <CheckCircle size={20} className="comp-vote-check" />}
            </button>
            <span className="comp-vote-vs">VS</span>
            <button className={`comp-vote-btn comp-vote-btn--b ${userVote === 'b' ? 'comp-vote-btn--selected-b' : ''}`} onClick={() => setUserVote(userVote === 'b' ? null : 'b')}>
              <div className="comp-vote-btn-name">{itemB?.product.name}</div>
              <div className="comp-vote-btn-brand">{itemB?.product.brand}</div>
              {userVote === 'b' && <CheckCircle size={20} className="comp-vote-check" />}
            </button>
          </div>
          <div className="comp-vote-results">
            <div className="comp-vote-labels">
              <span style={{ color: 'var(--brand-accent)', fontWeight: 700 }}>{pctA}%</span>
              <span style={{ fontWeight: 600 }}>{formatNumber(totalVotes)} votes</span>
              <span style={{ color: 'var(--score-excellent)', fontWeight: 700 }}>{100 - pctA}%</span>
            </div>
            <div className="vote-bar" style={{ height: 10, borderRadius: 5 }}>
              <div className="vote-bar__a" style={{ width: `${pctA}%` }} />
              <div className="vote-bar__b" style={{ width: `${100 - pctA}%` }} />
            </div>
          </div>
        </section>

        {/* Side-by-side comparison */}
        <section className="comp-sidebyside">
          <div className="comp-sidebyside-grid">
            {/* Column A */}
            <div className="comp-col card">
              <div className="comp-col-header" style={{ borderBottom: '3px solid var(--brand-accent)' }}>
                <div className="comp-col-placeholder">{itemA?.product.brand.charAt(0)}</div>
                <h3>{itemA?.product.name}</h3>
                <div className="comp-col-brand">{itemA?.product.brand}</div>
                {itemA?.product.price && <div className="comp-col-price">${itemA.product.price.toLocaleString()}</div>}
                <div className="comp-col-overall" style={{ color: getScoreColor(itemA?.product.overallScore || 0) }}>
                  {itemA?.product.overallScore}
                </div>
                <span className="demo-indicator">Demo score</span>
              </div>
            </div>
            {/* Column B */}
            <div className="comp-col card">
              <div className="comp-col-header" style={{ borderBottom: '3px solid var(--score-excellent)' }}>
                <div className="comp-col-placeholder">{itemB?.product.brand.charAt(0)}</div>
                <h3>{itemB?.product.name}</h3>
                <div className="comp-col-brand">{itemB?.product.brand}</div>
                {itemB?.product.price && <div className="comp-col-price">${itemB.product.price.toLocaleString()}</div>}
                <div className="comp-col-overall" style={{ color: getScoreColor(itemB?.product.overallScore || 0) }}>
                  {itemB?.product.overallScore}
                </div>
                <span className="demo-indicator">Demo score</span>
              </div>
            </div>
          </div>

          {/* Quality scores comparison */}
          <div className="comp-scores card">
            <h3 className="comp-scores-title">Quality Breakdown</h3>
            <div className="comp-scores-note">
              <AlertCircle size={14} /> All scores shown are demonstration data for illustration purposes only.
            </div>
            {itemA?.scores.map((scoreA, idx) => {
              const scoreB = itemB?.scores[idx];
              return (
                <div key={scoreA.criterion} className="comp-score-row">
                  <div className="comp-score-side">
                    <span className="comp-score-val" style={{ color: getScoreColor(scoreA.score) }}>{scoreA.score}</span>
                    <div className="score-bar" style={{ flex: 1 }}>
                      <div className="score-bar__fill" style={{ width: `${scoreA.score}%`, background: getScoreColor(scoreA.score) }} />
                    </div>
                  </div>
                  <div className="comp-score-label">{scoreA.criterion}</div>
                  <div className="comp-score-side comp-score-side--b">
                    <div className="score-bar" style={{ flex: 1 }}>
                      <div className="score-bar__fill" style={{ width: `${scoreB?.score || 0}%`, background: getScoreColor(scoreB?.score || 0) }} />
                    </div>
                    <span className="comp-score-val" style={{ color: getScoreColor(scoreB?.score || 0) }}>{scoreB?.score || '-'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Strengths & Weaknesses */}
          <div className="comp-sidebyside-grid">
            <div className="card" style={{ padding: 'var(--space-5)' }}>
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Strengths</h4>
              {itemA?.product.strengths.map(s => (
                <div key={s} className="comp-pro"><CheckCircle size={14} style={{ color: 'var(--success)' }} /> {s}</div>
              ))}
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, marginTop: 20 }}>Weaknesses</h4>
              {itemA?.product.weaknesses.map(w => (
                <div key={w} className="comp-con"><XCircle size={14} style={{ color: 'var(--error)' }} /> {w}</div>
              ))}
            </div>
            <div className="card" style={{ padding: 'var(--space-5)' }}>
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Strengths</h4>
              {itemB?.product.strengths.map(s => (
                <div key={s} className="comp-pro"><CheckCircle size={14} style={{ color: 'var(--success)' }} /> {s}</div>
              ))}
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, marginTop: 20 }}>Weaknesses</h4>
              {itemB?.product.weaknesses.map(w => (
                <div key={w} className="comp-con"><XCircle size={14} style={{ color: 'var(--error)' }} /> {w}</div>
              ))}
            </div>
          </div>

          {/* Summary */}
          {comp.summary && (
            <div className="comp-summary card">
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Summary</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{comp.summary}</p>
            </div>
          )}
        </section>

        {/* Comments */}
        <section className="comp-comments card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            <MessageSquare size={18} style={{ verticalAlign: -3 }} /> Discussion ({comp.commentCount})
          </h3>
          <div className="comp-comment-input">
            <textarea
              className="input"
              placeholder="Share your thoughts..."
              rows={3}
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button className="btn btn-sm btn-primary" style={{ alignSelf: 'flex-end', marginTop: 8 }} disabled={!commentText.trim()}>Comment</button>
          </div>
          <div className="comp-comments-list">
            {demoComments.map(c => (
              <div key={c.id} className="comp-comment">
                <div className="avatar avatar-sm">{c.author.displayName.charAt(0)}</div>
                <div className="comp-comment-content">
                  <div className="comp-comment-header">
                    <span className="comp-comment-author">{c.author.displayName}</span>
                    <span className="comp-comment-date">{c.createdAt}</span>
                  </div>
                  <p className="comp-comment-body">{c.body}</p>
                  <div className="comp-comment-actions">
                    <button className="btn btn-sm btn-ghost"><ThumbsUp size={13} /> {c.likes}</button>
                    <button className="btn btn-sm btn-ghost">Reply</button>
                  </div>
                  {c.replies.map(r => (
                    <div key={r.id} className="comp-comment comp-comment--reply">
                      <div className="avatar avatar-sm">{r.author.displayName.charAt(0)}</div>
                      <div className="comp-comment-content">
                        <div className="comp-comment-header">
                          <span className="comp-comment-author">{r.author.displayName}</span>
                        </div>
                        <p className="comp-comment-body">{r.body}</p>
                        <div className="comp-comment-actions">
                          <button className="btn btn-sm btn-ghost"><ThumbsUp size={13} /> {r.likes}</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <style>{`
        .comp-detail-header {
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-primary);
          padding: var(--space-5) 0 var(--space-6);
        }
        .comp-detail-top { display: flex; justify-content: space-between; gap: var(--space-4); }
        .comp-detail-title { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; margin-top: var(--space-2); }
        .comp-detail-desc { font-size: 15px; color: var(--text-secondary); margin-top: var(--space-2); }
        .comp-detail-meta {
          display: flex; align-items: center; gap: var(--space-2);
          font-size: 13px; color: var(--text-tertiary); margin-top: var(--space-3);
        }
        .comp-detail-meta-sep { color: var(--border-strong); }
        .comp-detail-actions { display: flex; gap: var(--space-2); flex-shrink: 0; }
        .comp-detail-body { padding: var(--space-6) var(--space-6) var(--space-16); display: flex; flex-direction: column; gap: var(--space-6); }

        .comp-vote-section { padding: var(--space-6); text-align: center; }
        .comp-vote-heading { font-size: 20px; font-weight: 700; margin-bottom: var(--space-5); }
        .comp-vote-options { display: flex; align-items: center; gap: var(--space-4); justify-content: center; margin-bottom: var(--space-5); }
        .comp-vote-btn {
          flex: 1; max-width: 280px; padding: var(--space-5);
          border: 2px solid var(--border-primary); border-radius: var(--radius-lg);
          text-align: center; position: relative; transition: all var(--transition-fast);
        }
        .comp-vote-btn:hover { border-color: var(--brand-accent); }
        .comp-vote-btn--selected { border-color: var(--brand-accent); background: var(--brand-accent-soft); }
        .comp-vote-btn--b:hover { border-color: var(--score-excellent); }
        .comp-vote-btn--selected-b { border-color: var(--score-excellent); background: var(--score-excellent-bg); }
        .comp-vote-btn-name { font-size: 16px; font-weight: 700; }
        .comp-vote-btn-brand { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
        .comp-vote-check { position: absolute; top: 8px; right: 8px; color: var(--success); }
        .comp-vote-vs { font-size: 14px; font-weight: 800; color: var(--text-tertiary); }
        .comp-vote-results { max-width: 600px; margin: 0 auto; }
        .comp-vote-labels { display: flex; justify-content: space-between; margin-bottom: var(--space-2); font-size: 14px; }

        .comp-sidebyside { display: flex; flex-direction: column; gap: var(--space-5); }
        .comp-sidebyside-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
        .comp-col-header { padding: var(--space-5); text-align: center; }
        .comp-col-placeholder {
          width: 56px; height: 56px; border-radius: var(--radius-lg);
          background: var(--bg-secondary); display: flex; align-items: center; justify-content: center;
          font-size: 22px; font-weight: 700; color: var(--text-tertiary); margin: 0 auto var(--space-3);
        }
        .comp-col-header h3 { font-size: 16px; font-weight: 700; }
        .comp-col-brand { font-size: 12px; color: var(--text-tertiary); margin-top: 2px; }
        .comp-col-price { font-size: 18px; font-weight: 700; margin-top: var(--space-2); }
        .comp-col-overall { font-size: 36px; font-weight: 800; margin-top: var(--space-3); }

        .comp-scores { padding: var(--space-5); }
        .comp-scores-title { font-size: 16px; font-weight: 700; margin-bottom: var(--space-2); }
        .comp-scores-note { font-size: 12px; color: var(--text-tertiary); display: flex; align-items: center; gap: 6px; margin-bottom: var(--space-5); }
        .comp-score-row {
          display: grid; grid-template-columns: 1fr auto 1fr; gap: var(--space-4);
          align-items: center; padding: var(--space-3) 0;
          border-bottom: 1px solid var(--border-secondary);
        }
        .comp-score-row:last-child { border-bottom: none; }
        .comp-score-side { display: flex; align-items: center; gap: var(--space-2); }
        .comp-score-side--b { flex-direction: row-reverse; }
        .comp-score-val { font-size: 15px; font-weight: 700; min-width: 28px; text-align: center; }
        .comp-score-label { font-size: 13px; font-weight: 600; text-align: center; white-space: nowrap; }

        .comp-pro, .comp-con {
          display: flex; align-items: flex-start; gap: 8px;
          font-size: 13px; color: var(--text-secondary); padding: 4px 0;
        }
        .comp-pro svg, .comp-con svg { flex-shrink: 0; margin-top: 2px; }

        .comp-summary { padding: var(--space-5); }

        .comp-comments { padding: var(--space-5); }
        .comp-comment-input { display: flex; flex-direction: column; margin-bottom: var(--space-5); }
        .comp-comments-list { display: flex; flex-direction: column; gap: var(--space-4); }
        .comp-comment { display: flex; gap: var(--space-3); }
        .comp-comment--reply { margin-top: var(--space-3); padding-left: var(--space-4); }
        .comp-comment-content { flex: 1; min-width: 0; }
        .comp-comment-header { display: flex; align-items: center; gap: var(--space-2); margin-bottom: 4px; }
        .comp-comment-author { font-size: 13px; font-weight: 600; }
        .comp-comment-date { font-size: 12px; color: var(--text-tertiary); }
        .comp-comment-body { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }
        .comp-comment-actions { display: flex; gap: var(--space-2); margin-top: var(--space-1); }

        @media (max-width: 768px) {
          .comp-detail-top { flex-direction: column; }
          .comp-detail-title { font-size: 22px; }
          .comp-vote-options { flex-direction: column; }
          .comp-vote-btn { max-width: 100%; }
          .comp-sidebyside-grid { grid-template-columns: 1fr; }
          .comp-score-row { grid-template-columns: 1fr; gap: var(--space-2); }
          .comp-score-label { text-align: left; }
          .comp-score-side--b { flex-direction: row; }
        }
      `}</style>
    </div>
  );
}
