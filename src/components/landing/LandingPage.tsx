import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  Shield, Activity, Bell, Globe, Zap, BarChart3,
  ArrowRight, Check, ChevronDown, ChevronUp, Users,
  Search, AlertTriangle, Link2, FileCheck, Eye
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';

export function LandingPage() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [scanUrl, setScanUrl] = useState('');

  const features = [
    { icon: <Activity size={22} />, title: 'Uptime Monitoring', desc: 'Know within minutes when your website goes down. Get alerted before your customers notice.' },
    { icon: <Link2 size={22} />, title: 'Broken Link Detection', desc: 'Find broken contact forms, booking links, and phone numbers that silently cost you leads.' },
    { icon: <FileCheck size={22} />, title: 'Form Validation', desc: 'Verify your quote forms, booking widgets, and contact forms actually submit successfully.' },
    { icon: <Bell size={22} />, title: 'Instant Alerts', desc: 'Get notified by email, SMS, or Slack the moment something breaks on your website.' },
    { icon: <Eye size={22} />, title: 'Visual Monitoring', desc: 'Detect unexpected changes to your pages that could confuse or lose visitors.' },
    { icon: <BarChart3 size={22} />, title: 'Weekly Reports', desc: 'Understand your website health at a glance with clear, actionable weekly summaries.' },
  ];

  const howItWorks = [
    { step: '01', title: 'Add Your Website', desc: 'Enter your URL and tell us which pages matter most — your homepage, contact form, booking page.' },
    { step: '02', title: 'We Watch Everything', desc: 'LeadGuard checks your important pages regularly, testing links, forms, and availability.' },
    { step: '03', title: 'Get Alerted Instantly', desc: 'When something breaks, you know immediately. Fix it before a single customer is lost.' },
  ];

  const pricing = [
    { name: 'Starter', price: '$19', period: '/month', desc: 'For small businesses', features: ['3 websites', 'Hourly checks', 'Email alerts', 'Weekly reports', 'Link checking'], cta: 'Start Free Trial' },
    { name: 'Professional', price: '$49', period: '/month', desc: 'For growing businesses', features: ['10 websites', '5-minute checks', 'Email + SMS alerts', 'Weekly + monthly reports', 'Form testing', 'Visual monitoring', 'Priority support'], cta: 'Start Free Trial', popular: true },
    { name: 'Agency', price: '$129', period: '/month', desc: 'For agencies & teams', features: ['50 websites', '1-minute checks', 'All alert channels', 'Client reports', 'Multi-client dashboard', 'White-label reports', 'API access', 'Dedicated support'], cta: 'Contact Sales' },
  ];

  const faqs = [
    { q: 'What does LeadGuard actually check?', a: 'LeadGuard monitors your website availability, checks that important links work (phone numbers, booking links, contact forms), verifies forms submit successfully, detects unexpected page changes, and tracks overall performance.' },
    { q: 'How quickly will I be notified?', a: 'Depending on your plan, we check your websites every 1 to 60 minutes. When an issue is detected, alerts are sent immediately via your preferred channels.' },
    { q: 'Do I need to install anything on my website?', a: 'No. LeadGuard monitors your website externally, just like a real customer would visit it. No code changes or plugins required.' },
    { q: 'Can I monitor client websites?', a: 'Yes. Our Agency plan is designed for web agencies and developers who manage multiple client websites. You get a multi-client dashboard and can generate branded reports.' },
    { q: 'Is there a free trial?', a: 'Yes. Every plan comes with a 14-day free trial. No credit card required to start.' },
  ];

  return (
    <div className="landing-page" style={{ background: '#050508', minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        padding: '0 24px', height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(5, 5, 8, 0.8)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <Logo size={28} showText />
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <a href="#features" style={{ padding: '8px 14px', fontSize: '14px', color: 'var(--color-text-secondary)', display: 'none' }} className="nav-link-desktop">Features</a>
          <a href="#pricing" style={{ padding: '8px 14px', fontSize: '14px', color: 'var(--color-text-secondary)', display: 'none' }} className="nav-link-desktop">Pricing</a>
          <Button variant="ghost" size="sm" onClick={() => navigate('/app')}>Sign In</Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/app')}>Get Started</Button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{
        paddingTop: '160px', paddingBottom: '120px',
        textAlign: 'center', position: 'relative', overflow: 'hidden',
        maxWidth: '1200px', margin: '0 auto', padding: '160px 24px 120px',
      }}>
        {/* Subtle glow */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -60%)',
          width: '600px', height: '400px',
          background: 'radial-gradient(ellipse, rgba(74,124,255,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '6px 16px', borderRadius: 'var(--radius-full)',
            background: 'var(--color-primary-muted)', marginBottom: '24px',
            fontSize: '13px', color: 'var(--color-primary)', fontWeight: 500,
          }}>
            <Shield size={14} /> Website Protection for Business
          </div>

          <h1 style={{
            fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 800,
            letterSpacing: '-0.04em', lineHeight: 1.1,
            maxWidth: '800px', margin: '0 auto 24px',
          }}>
            Your website should never cost you a customer.
          </h1>

          <p style={{
            fontSize: 'clamp(16px, 2vw, 19px)', color: 'var(--color-text-secondary)',
            maxWidth: '580px', margin: '0 auto 40px', lineHeight: 1.6,
          }}>
            LeadGuard watches over your website, catches important problems, and helps you keep your business running smoothly.
          </p>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <div style={{
              display: 'flex', alignItems: 'center',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 'var(--radius-lg)', overflow: 'hidden',
              maxWidth: '440px', width: '100%',
            }}>
              <input
                type="url"
                placeholder="Enter your website URL"
                value={scanUrl}
                onChange={e => setScanUrl(e.target.value)}
                style={{
                  flex: 1, height: '50px', padding: '0 16px',
                  background: 'transparent', color: 'var(--color-text)',
                  fontSize: '15px', border: 'none', outline: 'none',
                }}
              />
              <button
                onClick={() => navigate(scanUrl ? `/scanner?url=${encodeURIComponent(scanUrl)}` : '/scanner')}
                style={{
                  height: '42px', padding: '0 20px', margin: '4px',
                  background: 'var(--color-primary)', color: '#fff',
                  borderRadius: 'var(--radius-md)', fontSize: '14px',
                  fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                Scan My Website <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '16px' }}>
            Free scan — no account required
          </p>
        </div>
      </section>

      {/* Social proof bar */}
      <section style={{
        maxWidth: '800px', margin: '0 auto', padding: '0 24px 80px',
        display: 'flex', justifyContent: 'center', gap: '40px', flexWrap: 'wrap',
      }}>
        {[
          { value: '24/7', label: 'Uptime monitoring' },
          { value: '10s', label: 'Check intervals' },
          { value: 'AI', label: 'Anomaly detection' },
          { value: 'Instant', label: 'Alert delivery' },
        ].map(stat => (
          <div key={stat.label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-text)', letterSpacing: '-0.02em' }}>{stat.value}</div>
            <div style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>{stat.label}</div>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '12px' }}>How LeadGuard Works</h2>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: '500px', margin: '0 auto' }}>Three simple steps to protect your business from losing customers to website problems.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '32px' }}>
          {howItWorks.map(item => (
            <div key={item.step} style={{
              padding: '32px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 'var(--radius-xl)',
            }}>
              <div style={{
                fontSize: '13px', fontWeight: 700, color: 'var(--color-primary)',
                marginBottom: '16px', letterSpacing: '0.05em',
              }}>STEP {item.step}</div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px', letterSpacing: '-0.02em' }}>{item.title}</h3>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ maxWidth: '1000px', margin: '0 auto', padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '12px' }}>Everything You Need to Protect Your Website</h2>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: '500px', margin: '0 auto' }}>Comprehensive monitoring that catches the problems businesses actually lose customers to.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '24px' }}>
          {features.map(f => (
            <div key={f.title} style={{
              padding: '28px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 'var(--radius-lg)',
              transition: 'all var(--transition-fast)',
            }}>
              <div style={{
                width: '44px', height: '44px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-primary-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--color-primary)', marginBottom: '16px',
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>{f.title}</h3>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Agency section */}
      <section style={{ maxWidth: '1000px', margin: '0 auto', padding: '80px 24px' }}>
        <div style={{
          padding: '48px',
          background: 'linear-gradient(135deg, rgba(74,124,255,0.08) 0%, rgba(124,58,237,0.06) 100%)',
          border: '1px solid rgba(74,124,255,0.15)',
          borderRadius: 'var(--radius-xl)',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '40px',
          alignItems: 'center',
        }}>
          <div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '4px 12px', borderRadius: 'var(--radius-full)',
              background: 'rgba(74,124,255,0.15)', marginBottom: '16px',
              fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600,
            }}>
              <Users size={14} /> FOR AGENCIES
            </div>
            <h2 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '12px' }}>Monitor Every Client Website from One Dashboard</h2>
            <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, marginBottom: '24px' }}>
              Web agencies use LeadGuard to protect their clients' websites, generate professional reports, and prove the value of their maintenance contracts.
            </p>
            <Button variant="primary" onClick={() => navigate('/app/agency')}>
              Explore Agency Features <ArrowRight size={16} />
            </Button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {['Multi-client dashboard', 'Branded health reports', 'Client-specific monitoring', 'Team collaboration', 'White-label options'].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
                <Check size={16} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" style={{ maxWidth: '1100px', margin: '0 auto', padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '12px' }}>Simple, Transparent Pricing</h2>
          <p style={{ color: 'var(--color-text-secondary)' }}>Start free for 14 days. No credit card required.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '24px' }}>
          {pricing.map(plan => (
            <div key={plan.name} style={{
              padding: '36px 32px',
              background: plan.popular ? 'rgba(74,124,255,0.06)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${plan.popular ? 'rgba(74,124,255,0.25)' : 'rgba(255,255,255,0.06)'}`,
              borderRadius: 'var(--radius-xl)',
              position: 'relative',
            }}>
              {plan.popular && (
                <div style={{
                  position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)',
                  padding: '4px 14px', borderRadius: 'var(--radius-full)',
                  background: 'var(--color-primary)', color: '#fff',
                  fontSize: '12px', fontWeight: 600,
                }}>
                  Most Popular
                </div>
              )}
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>{plan.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)' }}>{plan.desc}</p>
              </div>
              <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                <span style={{ fontSize: '40px', fontWeight: 800, letterSpacing: '-0.03em' }}>{plan.price}</span>
                <span style={{ fontSize: '14px', color: 'var(--color-text-tertiary)' }}>{plan.period}</span>
              </div>
              <Button
                variant={plan.popular ? 'primary' : 'outline'}
                fullWidth
                onClick={() => navigate('/app')}
                style={{ marginBottom: '24px' }}
              >
                {plan.cta}
              </Button>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {plan.features.map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                    <Check size={14} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
                    {f}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section style={{ maxWidth: '700px', margin: '0 auto', padding: '80px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.03em', marginBottom: '12px' }}>Frequently Asked Questions</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {faqs.map((faq, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
            }}>
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '18px 20px', fontSize: '15px', fontWeight: 500, textAlign: 'left',
                }}
              >
                {faq.q}
                {openFaq === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {openFaq === i && (
                <div style={{ padding: '0 20px 18px', fontSize: '14px', color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section style={{
        maxWidth: '800px', margin: '0 auto', padding: '80px 24px 120px',
        textAlign: 'center',
      }}>
        <h2 style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '16px' }}>
          Stop losing customers to broken websites.
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: '32px', fontSize: '17px' }}>
          Start your free 14-day trial today. No credit card needed.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button variant="primary" size="lg" onClick={() => navigate('/app')}>
            Get Started Free <ArrowRight size={18} />
          </Button>
          <Button variant="outline" size="lg" onClick={() => navigate('/scanner')}>
            Try Free Scanner
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '48px 24px',
        maxWidth: '1000px', margin: '0 auto',
      }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))', gap: '32px',
          marginBottom: '40px',
        }}>
          <div>
            <Logo size={24} showText />
            <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginTop: '12px', lineHeight: 1.6 }}>
              Website protection for businesses that depend on their online presence.
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px', color: 'var(--color-text-secondary)' }}>Product</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { label: 'Features', href: '#features' },
                { label: 'Pricing', href: '#pricing' },
                { label: 'Free Scanner', href: '/scanner' },
                { label: 'Agency', href: '/app/agency' },
              ].map(l => (
                <a key={l.label} href={l.href} style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', textDecoration: 'none' }}>{l.label}</a>
              ))}
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px', color: 'var(--color-text-secondary)' }}>Company</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {['About', 'Blog', 'Careers', 'Contact'].map(l => (
                <span key={l} style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', cursor: 'default' }}>{l}</span>
              ))}
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px', color: 'var(--color-text-secondary)' }}>Legal</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {['Privacy', 'Terms', 'Security', 'Status'].map(l => (
                <span key={l} style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', cursor: 'default' }}>{l}</span>
              ))}
            </div>
          </div>
        </div>
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
        }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
            &copy; {new Date().getFullYear()} LeadGuard. All rights reserved.
          </span>
        </div>
      </footer>

      <style>{`
        @media (min-width: 768px) {
          .nav-link-desktop { display: inline-flex !important; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
