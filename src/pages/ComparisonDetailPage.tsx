import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Share2, Bookmark, BookmarkCheck, Eye, AlertCircle, CheckCircle, XCircle, ThumbsUp, Info, ChevronDown, ChevronUp, Send, Edit3, Trash2, Flag } from 'lucide-react';
import { formatNumber, getScoreColor } from '../data/demo-data';
import { categories } from '../data/categories';
import { useApp } from '../context/AppContext';
import { compareProducts, getScoreExplanation } from '../engine/quality';
import { useState, useMemo } from 'react';
import type { Comment } from '../data/types';

export function ComparisonDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, dispatch, hasVoted, getVote, isSaved, hasLiked, getCommentsFor } = useApp();
  const comp = state.comparisons.find(c => c.id === id) || state.userComparisons.find(c => c.id === id);

  const [voteReason, setVoteReason] = useState('');
  const [showVoteReason, setShowVoteReason] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [expandedScore, setExpandedScore] = useState<string | null>(null);
  const [commentSort, setCommentSort] = useState<'newest' | 'oldest' | 'popular'>('newest');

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

  const category = categories.find(c => c.id === comp.category);
  const criteria = category?.criteria || comp.criteria;
  const products = comp.items.map(i => i.product);

  const analysis = useMemo(() => {
    return compareProducts(products, criteria, comp.category);
  }, [comp.id]);

  const userVote = getVote(comp.id);
  const totalVotes = comp.voteCountA + comp.voteCountB;
  const pctA = totalVotes > 0 ? Math.round((comp.voteCountA / totalVotes) * 100) : 50;
  const saved = isSaved(comp.id);

  const comments = getCommentsFor(comp.id);

  const sortedComments = useMemo(() => {
    const sorted = [...comments];
    if (commentSort === 'newest') sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (commentSort === 'oldest') sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    if (commentSort === 'popular') sorted.sort((a, b) => b.likes - a.likes);
    return sorted;
  }, [comments, commentSort]);

  function handleVote(productId: string) {
    if (hasVoted(comp!.id)) {
      dispatch({ type: 'UNVOTE', comparisonId: comp!.id });
    } else {
      dispatch({ type: 'VOTE', comparisonId: comp!.id, choice: productId, reason: voteReason || undefined });
      setShowVoteReason(false);
      setVoteReason('');
    }
  }

  function handleSave() {
    if (saved) {
      dispatch({ type: 'UNSAVE_ITEM', id: comp!.id });
    } else {
      dispatch({ type: 'SAVE_ITEM', item: { id: comp!.id, type: 'comparison', timestamp: new Date().toISOString() } });
    }
  }

  function handleAddComment() {
    if (!commentText.trim()) return;
    const newComment: Comment = {
      id: `cmt_${Date.now()}`,
      author: state.currentUser,
      body: commentText.trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      replies: [],
    };
    dispatch({ type: 'ADD_COMMENT', targetId: comp!.id, comment: newComment });
    setCommentText('');
  }

  function handleReply(parentId: string) {
    if (!replyText.trim()) return;
    const reply: Comment = {
      id: `reply_${Date.now()}`,
      author: state.currentUser,
      body: replyText.trim(),
      createdAt: new Date().toISOString(),
      likes: 0,
      replies: [],
      parentId,
    };
    dispatch({ type: 'REPLY_COMMENT', targetId: comp!.id, parentId, reply });
    setReplyTo(null);
    setReplyText('');
  }

  function handleEditComment(commentId: string) {
    if (!editText.trim()) return;
    dispatch({ type: 'EDIT_COMMENT', targetId: comp!.id, commentId, body: editText.trim() });
    setEditingComment(null);
    setEditText('');
  }

  function handleDeleteComment(commentId: string) {
    dispatch({ type: 'DELETE_COMMENT', targetId: comp!.id, commentId });
  }

  function handleLikeComment(commentId: string) {
    if (hasLiked(commentId)) {
      dispatch({ type: 'UNLIKE_COMMENT', commentId });
    } else {
      dispatch({ type: 'LIKE_COMMENT', commentId });
    }
  }

  function renderComment(c: Comment, depth = 0) {
    const isEditing = editingComment === c.id;
    const isOwn = c.author.id === state.currentUser.id;
    const liked = hasLiked(c.id);

    return (
      <div key={c.id} className="cmt" style={{ marginLeft: depth > 0 ? 32 : 0 }}>
        <div className="avatar avatar-sm">{c.author.displayName.charAt(0)}</div>
        <div className="cmt-content">
          <div className="cmt-header">
            <span className="cmt-author">{c.author.displayName}</span>
            {c.author.badges?.length > 0 && <span className="badge badge--accent" style={{ fontSize: 10 }}>{c.author.badges[0]}</span>}
            <span className="cmt-date">{new Date(c.createdAt).toLocaleDateString()}</span>
          </div>
          {isEditing ? (
            <div className="cmt-edit">
              <textarea className="input" rows={2} value={editText} onChange={e => setEditText(e.target.value)} />
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn btn-sm btn-primary" onClick={() => handleEditComment(c.id)}>Save</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setEditingComment(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <p className="cmt-body">{c.body}</p>
          )}
          <div className="cmt-actions">
            <button className={`btn btn-sm btn-ghost ${liked ? 'cmt-liked' : ''}`} onClick={() => handleLikeComment(c.id)}>
              <ThumbsUp size={13} /> {c.likes}
            </button>
            {depth < 3 && (
              <button className="btn btn-sm btn-ghost" onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyText(''); }}>
                Reply
              </button>
            )}
            {isOwn && !isEditing && (
              <>
                <button className="btn btn-sm btn-ghost" onClick={() => { setEditingComment(c.id); setEditText(c.body); }}>
                  <Edit3 size={12} />
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => handleDeleteComment(c.id)}>
                  <Trash2 size={12} />
                </button>
              </>
            )}
            {!isOwn && (
              <button className="btn btn-sm btn-ghost"><Flag size={12} /></button>
            )}
          </div>
          {replyTo === c.id && (
            <div className="cmt-reply-box">
              <textarea className="input" rows={2} placeholder="Write a reply..." value={replyText} onChange={e => setReplyText(e.target.value)} />
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn btn-sm btn-primary" onClick={() => handleReply(c.id)} disabled={!replyText.trim()}>
                  <Send size={12} /> Reply
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => setReplyTo(null)}>Cancel</button>
              </div>
            </div>
          )}
          {c.replies.map(r => renderComment(r, depth + 1))}
        </div>
      </div>
    );
  }

  const itemA = comp.items[0];
  const itemB = comp.items[1];

  return (
    <div className="comp-detail">
      <div className="comp-detail-header">
        <div className="container">
          <button className="btn btn-sm btn-ghost" onClick={() => navigate('/compare')} style={{ marginBottom: 16 }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div className="comp-detail-top">
            <div>
              <span className="badge badge--default">{category?.name || comp.category}</span>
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
              <button className={`btn btn-sm ${saved ? 'btn-accent' : 'btn-secondary'}`} onClick={handleSave}>
                {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />} {saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container comp-detail-body">
        {/* Vote section */}
        <section className="comp-vote-section card">
          <h2 className="comp-vote-heading">Which would you choose?</h2>
          <div className="comp-vote-options">
            {comp.items.map((item, idx) => {
              const isSelected = userVote?.choice === item.productId;
              return (
                <button
                  key={item.productId}
                  className={`comp-vote-btn ${isSelected ? (idx === 0 ? 'comp-vote-btn--selected' : 'comp-vote-btn--selected-b') : (idx > 0 ? 'comp-vote-btn--b' : '')}`}
                  onClick={() => handleVote(item.productId)}
                >
                  <div className="comp-vote-btn-name">{item.product.name}</div>
                  <div className="comp-vote-btn-brand">{item.product.brand}</div>
                  {item.product.price && <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>${item.product.price.toLocaleString()}</div>}
                  {isSelected && <CheckCircle size={20} className="comp-vote-check" />}
                </button>
              );
            })}
          </div>

          {hasVoted(comp.id) && !showVoteReason && (
            <button className="btn btn-sm btn-ghost" style={{ margin: '0 auto', display: 'flex' }} onClick={() => setShowVoteReason(true)}>
              Explain your vote (optional)
            </button>
          )}
          {showVoteReason && (
            <div style={{ maxWidth: 500, margin: '0 auto', marginTop: 8 }}>
              <textarea className="input" rows={2} placeholder='e.g. "I prefer A because..."' value={voteReason} onChange={e => setVoteReason(e.target.value)} />
            </div>
          )}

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
            {totalVotes < 50 && (
              <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-tertiary)', marginTop: 6 }}>
                Small sample size — results may not represent broader opinions
              </div>
            )}
          </div>
        </section>

        {/* Side-by-side overview */}
        <section className="comp-sidebyside">
          <div className="comp-sidebyside-grid">
            {comp.items.map((item, idx) => (
              <div key={item.productId} className="comp-col card" onClick={() => navigate(`/product/${item.productId}`)} style={{ cursor: 'pointer' }}>
                <div className="comp-col-header" style={{ borderBottom: `3px solid ${idx === 0 ? 'var(--brand-accent)' : 'var(--score-excellent)'}` }}>
                  <div className="comp-col-placeholder">{item.product.brand.charAt(0)}</div>
                  <h3>{item.product.name}</h3>
                  <div className="comp-col-brand">{item.product.brand}</div>
                  {item.product.price && <div className="comp-col-price">${item.product.price.toLocaleString()}</div>}
                  <div className="comp-col-overall" style={{ color: getScoreColor(item.product.overallScore || 0) }}>
                    {item.product.overallScore ?? '—'}
                  </div>
                  <span className="demo-indicator">Demo score</span>
                </div>
              </div>
            ))}
          </div>

          {/* Specifications table */}
          {comp.items.length >= 2 && (
            <div className="comp-specs card" style={{ padding: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Specifications</h3>
              <div className="comp-specs-table">
                <div className="comp-spec-header-row">
                  <div className="comp-spec-key"></div>
                  {comp.items.map((item, idx) => (
                    <div key={item.productId} className="comp-spec-val" style={{ fontWeight: 700, color: idx === 0 ? 'var(--brand-accent)' : 'var(--score-excellent)' }}>
                      {item.product.name}
                    </div>
                  ))}
                </div>
                {(() => {
                  const allKeys = new Set<string>();
                  comp.items.forEach(i => Object.keys(i.product.specs).forEach(k => allKeys.add(k)));
                  return Array.from(allKeys).map(key => {
                    const vals = comp.items.map(i => i.product.specs[key] || '—');
                    const allSame = vals.every(v => v === vals[0]);
                    return (
                      <div key={key} className={`comp-spec-row ${!allSame ? 'comp-spec-row--diff' : ''}`}>
                        <div className="comp-spec-key">{key}</div>
                        {vals.map((v, i) => (
                          <div key={i} className="comp-spec-val">{v}</div>
                        ))}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* Quality breakdown with expandable explanations */}
          <div className="comp-scores card">
            <h3 className="comp-scores-title">Quality Breakdown</h3>
            <div className="comp-scores-note">
              <AlertCircle size={14} /> All scores shown are demonstration data for illustration purposes only.
            </div>
            {analysis.assessments[0]?.scores.map((scoreA, idx) => {
              const scoreB = analysis.assessments[1]?.scores[idx];
              const criterion = criteria.find(c => c.label === scoreA.criterion) || { key: scoreA.criterion, label: scoreA.criterion };
              const isExpanded = expandedScore === scoreA.criterion;
              const explanation = getScoreExplanation(criterion, scoreA);

              return (
                <div key={scoreA.criterion}>
                  <div className="comp-score-row" onClick={() => setExpandedScore(isExpanded ? null : scoreA.criterion)} style={{ cursor: 'pointer' }}>
                    <div className="comp-score-side">
                      <span className="comp-score-val" style={{ color: getScoreColor(scoreA.score) }}>{scoreA.score}</span>
                      <div className="score-bar" style={{ flex: 1 }}>
                        <div className="score-bar__fill" style={{ width: `${scoreA.score}%`, background: getScoreColor(scoreA.score) }} />
                      </div>
                    </div>
                    <div className="comp-score-label">
                      {scoreA.criterion}
                      {isExpanded ? <ChevronUp size={12} style={{ marginLeft: 4 }} /> : <ChevronDown size={12} style={{ marginLeft: 4 }} />}
                    </div>
                    <div className="comp-score-side comp-score-side--b">
                      <div className="score-bar" style={{ flex: 1 }}>
                        <div className="score-bar__fill" style={{ width: `${scoreB?.score || 0}%`, background: getScoreColor(scoreB?.score || 0) }} />
                      </div>
                      <span className="comp-score-val" style={{ color: getScoreColor(scoreB?.score || 0) }}>{scoreB?.score || '—'}</span>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="comp-score-explanation fade-in">
                      <div className="comp-score-explain-row"><Info size={12} /> <strong>What is evaluated:</strong> {explanation.whatIsEvaluated}</div>
                      <div className="comp-score-explain-row"><strong>Methodology:</strong> {explanation.howCalculated}</div>
                      <div className="comp-score-explain-row"><strong>Evidence:</strong> {explanation.evidenceUsed.join('; ')}</div>
                      {explanation.unavailableInfo.length > 0 && (
                        <div className="comp-score-explain-row"><strong>Missing:</strong> {explanation.unavailableInfo.join(', ')}</div>
                      )}
                      <div className="comp-score-explain-row"><strong>Confidence:</strong> {explanation.confidenceLevel}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Strengths & Weaknesses */}
          <div className="comp-sidebyside-grid">
            {comp.items.map(item => (
              <div key={item.productId} className="card" style={{ padding: 'var(--space-5)' }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{item.product.name}</h4>
                <h5 style={{ fontSize: 12, fontWeight: 600, color: 'var(--success)', marginBottom: 8 }}>Strengths</h5>
                {item.product.strengths.map(s => (
                  <div key={s} className="comp-pro"><CheckCircle size={14} style={{ color: 'var(--success)' }} /> {s}</div>
                ))}
                <h5 style={{ fontSize: 12, fontWeight: 600, color: 'var(--error)', marginBottom: 8, marginTop: 16 }}>Weaknesses</h5>
                {item.product.weaknesses.map(w => (
                  <div key={w} className="comp-con"><XCircle size={14} style={{ color: 'var(--error)' }} /> {w}</div>
                ))}
              </div>
            ))}
          </div>

          {/* Price & Value analysis */}
          {comp.items.every(i => i.product.price) && (
            <div className="card" style={{ padding: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Price & Value</h3>
              <div className="comp-sidebyside-grid">
                {comp.items.map(item => (
                  <div key={item.productId} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>${item.product.price?.toLocaleString()}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 4 }}>{item.product.name}</div>
                  </div>
                ))}
              </div>
              {comp.items.length === 2 && itemA?.product.price && itemB?.product.price && (
                <div style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--text-secondary)' }}>
                  <strong>${Math.abs(itemA.product.price - itemB.product.price).toLocaleString()}</strong> price difference
                  {' · '}
                  {itemA.product.price < itemB.product.price
                    ? `${itemA.product.name} is ${Math.round(((itemB.product.price - itemA.product.price) / itemB.product.price) * 100)}% less expensive`
                    : `${itemB.product.name} is ${Math.round(((itemA.product.price - itemB.product.price) / itemA.product.price) * 100)}% less expensive`
                  }
                </div>
              )}
              <div className="demo-indicator" style={{ margin: '12px auto 0', display: 'table' }}>Prices are demo data</div>
            </div>
          )}

          {/* Final Analysis */}
          <div className="comp-analysis card" style={{ padding: 'var(--space-5)' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Analysis</h3>
            {analysis.analysis.disclaimer && (
              <div className="comp-scores-note" style={{ marginBottom: 16 }}>
                <AlertCircle size={14} /> {analysis.analysis.disclaimer}
              </div>
            )}
            {analysis.analysis.biggestDifferences.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Biggest Differences</h4>
                {analysis.analysis.biggestDifferences.slice(0, 5).map(diff => {
                  const product = products.find(p => p.id === diff.advantageProduct);
                  return (
                    <div key={diff.criterion} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '4px 0' }}>
                      <strong>{diff.criterion}</strong>: {product?.name} leads by {diff.difference} points
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ marginBottom: 16 }}>
              <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Who should choose what</h4>
              {products.map(p => (
                <div key={p.id} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '4px 0' }}>
                  <strong>{p.name}</strong>: {analysis.analysis.whoShouldChooseWhat[p.id]}
                </div>
              ))}
            </div>
            {analysis.analysis.missingInformation.length > 0 && (
              <div>
                <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--warning)' }}>Missing Information</h4>
                {analysis.analysis.missingInformation.map((info, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--text-tertiary)', padding: '2px 0' }}>{info}</div>
                ))}
              </div>
            )}
          </div>

          {comp.summary && (
            <div className="comp-summary card">
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Summary</h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{comp.summary}</p>
            </div>
          )}
        </section>

        {/* Comments */}
        <section className="comp-comments card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              <MessageSquare size={18} style={{ verticalAlign: -3 }} /> Discussion ({comments.length})
            </h3>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['newest', 'oldest', 'popular'] as const).map(s => (
                <button key={s} className={`btn btn-sm ${commentSort === s ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setCommentSort(s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="comp-comment-input">
            <textarea
              className="input"
              placeholder="Share your thoughts..."
              rows={3}
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button className="btn btn-sm btn-primary" style={{ alignSelf: 'flex-end', marginTop: 8 }} disabled={!commentText.trim()} onClick={handleAddComment}>
              <Send size={14} /> Comment
            </button>
          </div>

          <div className="comp-comments-list">
            {sortedComments.map(c => renderComment(c))}
            {comments.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-tertiary)', fontSize: 13 }}>
                No comments yet. Be the first to share your thoughts!
              </div>
            )}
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
        .comp-vote-options { display: flex; align-items: center; gap: var(--space-4); justify-content: center; margin-bottom: var(--space-5); flex-wrap: wrap; }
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
        .comp-vote-results { max-width: 600px; margin: 0 auto; }
        .comp-vote-labels { display: flex; justify-content: space-between; margin-bottom: var(--space-2); font-size: 14px; }

        .comp-sidebyside { display: flex; flex-direction: column; gap: var(--space-5); }
        .comp-sidebyside-grid { display: grid; grid-template-columns: repeat(${Math.min(comp.items.length, 3)}, 1fr); gap: var(--space-4); }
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

        .comp-specs-table { overflow-x: auto; }
        .comp-spec-header-row, .comp-spec-row { display: grid; grid-template-columns: 160px repeat(${comp.items.length}, 1fr); gap: var(--space-3); padding: var(--space-2) 0; border-bottom: 1px solid var(--border-secondary); font-size: 13px; }
        .comp-spec-header-row { border-bottom: 2px solid var(--border-primary); padding-bottom: var(--space-3); }
        .comp-spec-key { color: var(--text-secondary); font-weight: 500; }
        .comp-spec-val { font-weight: 400; }
        .comp-spec-row--diff { background: var(--brand-accent-soft); margin: 0 calc(-1 * var(--space-5)); padding-left: var(--space-5); padding-right: var(--space-5); }
        .comp-spec-row--diff .comp-spec-val { font-weight: 600; }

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
        .comp-score-label { font-size: 13px; font-weight: 600; text-align: center; white-space: nowrap; display: flex; align-items: center; justify-content: center; }
        .comp-score-explanation {
          padding: var(--space-3) var(--space-4); margin: 0 0 var(--space-3);
          background: var(--bg-secondary); border-radius: var(--radius-md); font-size: 12px;
        }
        .comp-score-explain-row { padding: 3px 0; color: var(--text-secondary); display: flex; gap: 6px; align-items: flex-start; }
        .comp-score-explain-row strong { color: var(--text-primary); white-space: nowrap; }

        .comp-pro, .comp-con {
          display: flex; align-items: flex-start; gap: 8px;
          font-size: 13px; color: var(--text-secondary); padding: 4px 0;
        }
        .comp-pro svg, .comp-con svg { flex-shrink: 0; margin-top: 2px; }
        .comp-summary { padding: var(--space-5); }
        .comp-analysis {}

        .comp-comments { padding: var(--space-5); }
        .comp-comment-input { display: flex; flex-direction: column; margin-bottom: var(--space-5); }
        .comp-comments-list { display: flex; flex-direction: column; gap: var(--space-4); }

        .cmt { display: flex; gap: var(--space-3); padding: var(--space-2) 0; }
        .cmt-content { flex: 1; min-width: 0; }
        .cmt-header { display: flex; align-items: center; gap: var(--space-2); margin-bottom: 4px; }
        .cmt-author { font-size: 13px; font-weight: 600; }
        .cmt-date { font-size: 12px; color: var(--text-tertiary); }
        .cmt-body { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }
        .cmt-actions { display: flex; gap: var(--space-2); margin-top: var(--space-1); }
        .cmt-liked { color: var(--brand-accent) !important; }
        .cmt-edit { margin-top: 4px; }
        .cmt-reply-box { margin-top: 8px; }

        @media (max-width: 768px) {
          .comp-detail-top { flex-direction: column; }
          .comp-detail-title { font-size: 22px; }
          .comp-vote-options { flex-direction: column; }
          .comp-vote-btn { max-width: 100%; }
          .comp-sidebyside-grid { grid-template-columns: 1fr; }
          .comp-score-row { grid-template-columns: 1fr; gap: var(--space-2); }
          .comp-score-label { text-align: left; justify-content: flex-start; }
          .comp-score-side--b { flex-direction: row; }
          .comp-spec-header-row, .comp-spec-row { grid-template-columns: 120px repeat(${comp.items.length}, 1fr); font-size: 12px; }
        }
      `}</style>
    </div>
  );
}
