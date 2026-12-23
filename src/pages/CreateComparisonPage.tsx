import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search, X, Plus, Check, Sliders, AlertCircle, Sparkles } from 'lucide-react';
import { categories } from '../data/categories';
import { useApp } from '../context/AppContext';
import type { Product, Comparison, QualityCriterion } from '../data/types';

type Step = 'category' | 'items' | 'priorities' | 'review';

export function CreateComparisonPage() {
  const navigate = useNavigate();
  const { state, dispatch } = useApp();
  const [step, setStep] = useState<Step>('category');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedItems, setSelectedItems] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customWeights, setCustomWeights] = useState<Record<string, number>>({});
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const category = categories.find(c => c.id === selectedCategory);
  const criteria = category?.criteria || [];

  const filteredProducts = useMemo(() => {
    let prods = state.products;
    if (selectedCategory) {
      prods = prods.filter(p => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      prods = prods.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }
    return prods.filter(p => !selectedItems.some(s => s.id === p.id));
  }, [state.products, selectedCategory, searchQuery, selectedItems]);

  function addItem(product: Product) {
    if (selectedItems.length >= 5) return;
    if (selectedItems.some(s => s.id === product.id)) return;
    setSelectedItems(prev => [...prev, product]);
    setSearchQuery('');
  }

  function removeItem(productId: string) {
    setSelectedItems(prev => prev.filter(p => p.id !== productId));
  }

  function handleWeightChange(key: string, value: number) {
    setCustomWeights(prev => ({ ...prev, [key]: value }));
  }

  function generateTitle(): string {
    if (title.trim()) return title;
    if (selectedItems.length === 2) {
      return `${selectedItems[0].name} vs ${selectedItems[1].name}`;
    }
    return selectedItems.map(p => p.name).join(' vs ');
  }

  function handleCreate() {
    const compTitle = generateTitle();
    const newComparison: Comparison = {
      id: `uc_${Date.now()}`,
      title: compTitle,
      description: description || `Comparing ${selectedItems.map(p => p.name).join(', ')} across key quality dimensions.`,
      category: selectedCategory,
      items: selectedItems.map(p => ({
        productId: p.id,
        product: p,
        scores: p.qualityScores,
      })),
      criteria: criteria.map(c => ({
        ...c,
        weight: customWeights[c.key] ?? c.weight,
      })),
      author: state.currentUser,
      createdAt: new Date().toISOString().split('T')[0],
      voteCountA: 0,
      voteCountB: 0,
      commentCount: 0,
      viewCount: 0,
      summary: '',
      tags: [selectedCategory, ...selectedItems.map(p => p.brand.toLowerCase())],
      status: 'active',
    };

    dispatch({ type: 'CREATE_COMPARISON', comparison: newComparison });
    navigate(`/compare/${newComparison.id}`);
  }

  const canProceed: Record<Step, boolean> = {
    category: !!selectedCategory,
    items: selectedItems.length >= 2,
    priorities: true,
    review: !!generateTitle(),
  };

  const stepOrder: Step[] = ['category', 'items', 'priorities', 'review'];
  const stepIndex = stepOrder.indexOf(step);

  function nextStep() {
    if (stepIndex < stepOrder.length - 1 && canProceed[step]) {
      setStep(stepOrder[stepIndex + 1]);
    }
  }

  function prevStep() {
    if (stepIndex > 0) {
      setStep(stepOrder[stepIndex - 1]);
    }
  }

  return (
    <div className="create-comp">
      <div className="create-comp-header">
        <div className="container">
          <button className="btn btn-sm btn-ghost" onClick={() => navigate('/compare')}>
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="create-comp-title">Create Comparison</h1>

          <div className="create-comp-steps">
            {stepOrder.map((s, i) => (
              <div key={s} className={`create-step ${i <= stepIndex ? 'create-step--active' : ''} ${i < stepIndex ? 'create-step--done' : ''}`}>
                <div className="create-step-num">{i < stepIndex ? <Check size={14} /> : i + 1}</div>
                <span className="create-step-label">
                  {s === 'category' ? 'Category' : s === 'items' ? 'Items' : s === 'priorities' ? 'Priorities' : 'Review'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container create-comp-body">
        {step === 'category' && (
          <div className="create-section fade-in">
            <h2 className="create-section-title">What do you want to compare?</h2>
            <p className="create-section-desc">Select a category to get started. This determines the quality criteria used for evaluation.</p>
            <div className="create-cat-grid">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  className={`create-cat-card card ${selectedCategory === cat.id ? 'create-cat-card--selected' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <div className="create-cat-icon">{cat.name.charAt(0)}</div>
                  <div className="create-cat-name">{cat.name}</div>
                  <div className="create-cat-desc">{cat.description}</div>
                  {selectedCategory === cat.id && <Check size={18} className="create-cat-check" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'items' && (
          <div className="create-section fade-in">
            <h2 className="create-section-title">Select items to compare</h2>
            <p className="create-section-desc">Add 2 to 5 items. Search for products or browse the {category?.name} catalog.</p>

            {selectedItems.length > 0 && (
              <div className="create-selected-items">
                {selectedItems.map((item, i) => (
                  <div key={item.id} className="create-selected-item card">
                    <div className="create-item-placeholder">{item.brand.charAt(0)}</div>
                    <div className="create-item-info">
                      <div className="create-item-name">{item.name}</div>
                      <div className="create-item-brand">{item.brand}</div>
                    </div>
                    {item.price && <div className="create-item-price">${item.price.toLocaleString()}</div>}
                    <button className="btn btn-icon" onClick={() => removeItem(item.id)} aria-label="Remove">
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {selectedItems.length < 5 && (
              <div className="create-search-area">
                <div className="create-search-box">
                  <Search size={16} />
                  <input
                    className="create-search-input"
                    placeholder={`Search ${category?.name || ''} products...`}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="create-product-list">
                  {filteredProducts.length === 0 ? (
                    <div className="create-empty">
                      <AlertCircle size={20} />
                      <span>No matching products found in the {category?.name} catalog.</span>
                    </div>
                  ) : (
                    filteredProducts.map(product => (
                      <button key={product.id} className="create-product-row card card-interactive" onClick={() => addItem(product)}>
                        <div className="create-item-placeholder" style={{ width: 36, height: 36, fontSize: 14 }}>{product.brand.charAt(0)}</div>
                        <div className="create-item-info">
                          <div className="create-item-name">{product.name}</div>
                          <div className="create-item-brand">{product.brand} · {product.subcategory || product.category}</div>
                        </div>
                        {product.price && <div className="create-item-price">${product.price.toLocaleString()}</div>}
                        {product.overallScore && (
                          <div className="create-item-score">{product.overallScore}</div>
                        )}
                        <Plus size={16} className="create-add-icon" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'priorities' && (
          <div className="create-section fade-in">
            <h2 className="create-section-title">
              <Sliders size={20} /> What matters most to you?
            </h2>
            <p className="create-section-desc">Adjust the importance of each criterion. This affects how the overall score is calculated.</p>

            <div className="create-priorities">
              {criteria.map(criterion => {
                const weight = customWeights[criterion.key] ?? (criterion.weight || 1);
                return (
                  <div key={criterion.key} className="create-priority-row">
                    <div className="create-priority-info">
                      <div className="create-priority-label">{criterion.label}</div>
                      <div className="create-priority-desc">{criterion.description}</div>
                    </div>
                    <div className="create-priority-slider">
                      <input
                        type="range"
                        min={0}
                        max={10}
                        step={1}
                        value={Math.round(weight * 10)}
                        onChange={e => handleWeightChange(criterion.key, Number(e.target.value) / 10)}
                        className="create-slider"
                      />
                      <span className="create-priority-val">{Math.round(weight * 10)}/10</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 'review' && (
          <div className="create-section fade-in">
            <h2 className="create-section-title">
              <Sparkles size={20} /> Review & Create
            </h2>

            <div className="create-review-form">
              <label className="create-label">Title</label>
              <input
                className="input input-lg"
                placeholder={generateTitle()}
                value={title}
                onChange={e => setTitle(e.target.value)}
              />

              <label className="create-label" style={{ marginTop: 16 }}>Description (optional)</label>
              <textarea
                className="input"
                rows={3}
                placeholder="Add context about this comparison..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />

              <div className="create-toggle-row" style={{ marginTop: 16 }}>
                <label className="create-label" style={{ margin: 0 }}>Publish to community</label>
                <button
                  className={`create-toggle ${isPublic ? 'create-toggle--on' : ''}`}
                  onClick={() => setIsPublic(!isPublic)}
                  aria-label={isPublic ? 'Public' : 'Private'}
                >
                  <div className="create-toggle-thumb" />
                </button>
              </div>
            </div>

            <div className="create-review-summary card" style={{ marginTop: 24, padding: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Summary</h3>
              <div className="create-review-line"><span>Category:</span> <strong>{category?.name}</strong></div>
              <div className="create-review-line"><span>Items:</span> <strong>{selectedItems.map(p => p.name).join(', ')}</strong></div>
              <div className="create-review-line"><span>Criteria:</span> <strong>{criteria.length} dimensions</strong></div>
              <div className="create-review-line"><span>Visibility:</span> <strong>{isPublic ? 'Public' : 'Private'}</strong></div>
            </div>
          </div>
        )}
      </div>

      <div className="create-comp-footer">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button className="btn btn-md btn-secondary" onClick={prevStep} disabled={stepIndex === 0}>
            <ArrowLeft size={16} /> Previous
          </button>
          {step === 'review' ? (
            <button className="btn btn-md btn-accent" onClick={handleCreate} disabled={!canProceed.review}>
              <Sparkles size={16} /> Create Comparison
            </button>
          ) : (
            <button className="btn btn-md btn-primary" onClick={nextStep} disabled={!canProceed[step]}>
              Next <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>

      <style>{`
        .create-comp-header {
          background: var(--bg-primary); border-bottom: 1px solid var(--border-primary);
          padding: var(--space-5) 0;
        }
        .create-comp-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; margin: var(--space-3) 0; }
        .create-comp-steps { display: flex; gap: var(--space-6); margin-top: var(--space-4); }
        .create-step { display: flex; align-items: center; gap: var(--space-2); opacity: 0.4; }
        .create-step--active { opacity: 1; }
        .create-step-num {
          width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700; border: 2px solid var(--border-strong); color: var(--text-tertiary);
        }
        .create-step--active .create-step-num { border-color: var(--brand-accent); color: var(--brand-accent); background: var(--brand-accent-soft); }
        .create-step--done .create-step-num { border-color: var(--success); color: white; background: var(--success); }
        .create-step-label { font-size: 13px; font-weight: 500; }

        .create-comp-body { padding: var(--space-6) var(--space-6) var(--space-16); }
        .create-section-title { font-size: 20px; font-weight: 700; margin-bottom: var(--space-2); display: flex; align-items: center; gap: 8px; }
        .create-section-desc { font-size: 14px; color: var(--text-secondary); margin-bottom: var(--space-6); }

        .create-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-3); }
        .create-cat-card {
          padding: var(--space-4); text-align: center; cursor: pointer; position: relative;
          transition: all var(--transition-fast); border: 2px solid transparent;
        }
        .create-cat-card:hover { border-color: var(--border-strong); }
        .create-cat-card--selected { border-color: var(--brand-accent); background: var(--brand-accent-soft); }
        .create-cat-icon {
          width: 44px; height: 44px; border-radius: var(--radius-lg); background: var(--bg-tertiary);
          display: flex; align-items: center; justify-content: center;
          font-size: 18px; font-weight: 700; color: var(--text-tertiary); margin: 0 auto var(--space-2);
        }
        .create-cat-name { font-size: 14px; font-weight: 600; }
        .create-cat-desc { font-size: 11px; color: var(--text-tertiary); margin-top: 2px; }
        .create-cat-check { position: absolute; top: 8px; right: 8px; color: var(--brand-accent); }

        .create-selected-items { display: flex; flex-direction: column; gap: var(--space-2); margin-bottom: var(--space-5); }
        .create-selected-item { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); }
        .create-item-placeholder {
          width: 44px; height: 44px; border-radius: var(--radius-md); background: var(--bg-tertiary);
          display: flex; align-items: center; justify-content: center;
          font-size: 16px; font-weight: 700; color: var(--text-tertiary); flex-shrink: 0;
        }
        .create-item-info { flex: 1; min-width: 0; }
        .create-item-name { font-size: 14px; font-weight: 600; }
        .create-item-brand { font-size: 12px; color: var(--text-tertiary); }
        .create-item-price { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .create-item-score { font-size: 14px; font-weight: 700; color: var(--score-excellent); }

        .create-search-area { margin-top: var(--space-3); }
        .create-search-box {
          display: flex; align-items: center; gap: var(--space-2);
          padding: var(--space-3) var(--space-4); border: 1px solid var(--border-primary);
          border-radius: var(--radius-lg); background: var(--bg-primary); margin-bottom: var(--space-3);
        }
        .create-search-box:focus-within { border-color: var(--brand-accent); box-shadow: 0 0 0 3px var(--brand-accent-soft); }
        .create-search-box svg { color: var(--text-tertiary); flex-shrink: 0; }
        .create-search-input { border: none; background: none; outline: none; flex: 1; font-size: 14px; }
        .create-product-list { display: flex; flex-direction: column; gap: var(--space-2); max-height: 400px; overflow-y: auto; }
        .create-product-row { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); }
        .create-add-icon { color: var(--text-tertiary); flex-shrink: 0; }
        .create-empty { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-5); color: var(--text-tertiary); font-size: 13px; }

        .create-priorities { display: flex; flex-direction: column; gap: var(--space-5); }
        .create-priority-row { display: flex; align-items: center; gap: var(--space-6); }
        .create-priority-info { flex: 1; min-width: 0; }
        .create-priority-label { font-size: 14px; font-weight: 600; }
        .create-priority-desc { font-size: 12px; color: var(--text-tertiary); }
        .create-priority-slider { display: flex; align-items: center; gap: var(--space-3); min-width: 200px; }
        .create-slider {
          flex: 1; -webkit-appearance: none; height: 6px; border-radius: 3px;
          background: var(--bg-tertiary); outline: none;
        }
        .create-slider::-webkit-slider-thumb {
          -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%;
          background: var(--brand-accent); cursor: pointer; border: 2px solid white;
          box-shadow: var(--shadow-sm);
        }
        .create-priority-val { font-size: 13px; font-weight: 600; min-width: 36px; text-align: right; }

        .create-review-form {}
        .create-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: var(--space-2); }
        .create-toggle-row { display: flex; align-items: center; justify-content: space-between; }
        .create-toggle {
          width: 44px; height: 24px; border-radius: 12px; background: var(--bg-tertiary); position: relative;
          transition: background var(--transition-fast); padding: 2px;
        }
        .create-toggle--on { background: var(--brand-accent); }
        .create-toggle-thumb {
          width: 20px; height: 20px; border-radius: 50%; background: white; box-shadow: var(--shadow-sm);
          transition: transform var(--transition-fast);
        }
        .create-toggle--on .create-toggle-thumb { transform: translateX(20px); }

        .create-review-summary {}
        .create-review-line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: var(--text-secondary); border-bottom: 1px solid var(--border-secondary); }
        .create-review-line:last-child { border-bottom: none; }

        .create-comp-footer {
          position: sticky; bottom: 0; background: var(--bg-primary); border-top: 1px solid var(--border-primary);
          padding: var(--space-4) 0; z-index: 10;
        }

        @media (max-width: 768px) {
          .create-comp-steps { gap: var(--space-3); }
          .create-step-label { display: none; }
          .create-cat-grid { grid-template-columns: repeat(2, 1fr); }
          .create-priority-row { flex-direction: column; align-items: stretch; gap: var(--space-2); }
          .create-priority-slider { min-width: 0; }
        }
      `}</style>
    </div>
  );
}
