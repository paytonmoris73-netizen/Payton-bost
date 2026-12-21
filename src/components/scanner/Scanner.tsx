import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ArrowRight, CheckCircle2, AlertTriangle, XCircle, Globe, Link2, FileCheck, Gauge, Eye, Shield } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Logo } from '../ui/Logo';
import { useData } from '../../lib/DataContext';
import { api } from '../../lib/api';

type ScanState = 'idle' | 'scanning' | 'done' | 'error';

interface ScanCheck {
  category: string;
  name: string;
  status: 'pass' | 'warning' | 'fail';
  detail: string;
}

const categoryIcons: Record<string, React.ReactNode> = {
  'Availability': <Globe size={18} />,
  'Performance': <Gauge size={18} />,
  'Security': <Shield size={18} />,
  'Business': <FileCheck size={18} />,
  'Links': <Link2 size={18} />,
  'SEO': <Eye size={18} />,
};

const demoResults: ScanCheck[] = [
  { category: 'Availability', name: 'Website Reachable', status: 'pass', detail: 'Homepage loaded successfully with a 200 status code in 340ms.' },
  { category: 'Performance', name: 'Response Time', status: 'pass', detail: '340ms response time.' },
  { category: 'Security', name: 'HTTPS', status: 'pass', detail: 'Site uses HTTPS.' },
  { category: 'Security', name: 'SSL Certificate', status: 'pass', detail: 'Certificate valid for 243 more days.' },
  { category: 'Business', name: 'Contact Page Link', status: 'pass', detail: 'Found a link to a contact page.' },
  { category: 'Links', name: 'Internal Links', status: 'warning', detail: 'Found 2 links returning 404 errors on the homepage.' },
  { category: 'SEO', name: 'Basic SEO', status: 'pass', detail: 'Has title and meta description.' },
];

function scoreToGrade(score: number): string {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'A-';
  if (score >= 80) return 'B+';
  if (score >= 75) return 'B';
  if (score >= 70) return 'B-';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

export function Scanner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { backendAvailable } = useData();
  const [url, setUrl] = useState(searchParams.get('url') || '');
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [results, setResults] = useState<ScanCheck[]>([]);
  const [score, setScore] = useState(0);
  const [overallStatus, setOverallStatus] = useState('');

  const startScan = async () => {
    if (!url) { setError('Please enter a URL'); return; }
    if (!url.includes('.')) { setError('Please enter a valid URL'); return; }
    setError('');
    setScanState('scanning');
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 10 + 3, 90));
    }, 300);

    if (backendAvailable) {
      try {
        let urlVal = url.trim();
        if (!urlVal.startsWith('http')) urlVal = 'https://' + urlVal;
        const data = await api.scanner.scan(urlVal);
        clearInterval(progressInterval);
        setProgress(100);
        const mapped = data.checks.map((c: any) => ({
          ...c,
          status: c.status === 'pass' ? 'pass' as const : c.status === 'warning' ? 'warning' as const : 'fail' as const,
        }));
        setResults(mapped);
        setScore(data.score);
        setOverallStatus(data.overallStatus);
        setScanState('done');
      } catch (e: any) {
        clearInterval(progressInterval);
        setProgress(0);
        setError(e.message || 'Scan failed');
        setScanState('error');
      }
    } else {
      setTimeout(() => {
        clearInterval(progressInterval);
        setProgress(100);
        setResults(demoResults);
        setScore(80);
        setOverallStatus('healthy');
        setScanState('done');
      }, 2500);
    }
  };

  const displayResults = results.length > 0 ? results : demoResults;
  const passCount = displayResults.filter(r => r.status === 'pass').length;
  const warnCount = displayResults.filter(r => r.status === 'warning').length;
  const failCount = displayResults.filter(r => r.status === 'fail').length;
  const grade = scoreToGrade(score || 80);

  return (
    <div style={{ minHeight: '100vh', background: '#050508' }}>
      {/* Nav */}
      <nav style={{
        padding: '0 24px', height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <div onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <Logo size={28} showText />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="ghost" size="sm" onClick={() => navigate('/app')}>Sign In</Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/app')}>Get Started</Button>
        </div>
      </nav>

      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '60px 24px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '12px' }}>
            Find out what's wrong with your website.
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '16px' }}>
            Free website health scan — no account required.
          </p>
        </div>

        {/* Input */}
        <div style={{
          display: 'flex', gap: '8px', marginBottom: '20px',
          background: 'rgba(255,255,255,0.04)',
          border: `1px solid ${error ? 'var(--color-danger)' : 'rgba(255,255,255,0.1)'}`,
          borderRadius: 'var(--radius-lg)', padding: '6px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1, gap: '10px', paddingLeft: '12px' }}>
            <Search size={18} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
            <input
              type="url"
              placeholder="https://your-website.com"
              value={url}
              onChange={e => { setUrl(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && startScan()}
              style={{
                flex: 1, height: '44px', background: 'transparent',
                color: 'var(--color-text)', fontSize: '15px',
                border: 'none', outline: 'none',
              }}
              disabled={scanState === 'scanning'}
            />
          </div>
          <Button
            variant="primary"
            size="lg"
            onClick={startScan}
            loading={scanState === 'scanning'}
            disabled={scanState === 'scanning'}
          >
            {scanState === 'scanning' ? 'Scanning...' : scanState === 'done' ? 'Scan Again' : 'Scan Website'}
          </Button>
        </div>
        {error && <p style={{ fontSize: '13px', color: 'var(--color-danger)', marginBottom: '16px', paddingLeft: '8px' }}>{error}</p>}

        {/* Scanning state */}
        {scanState === 'scanning' && (
          <Card style={{ marginBottom: '24px', textAlign: 'center', padding: '40px' }}>
            <div style={{
              width: '60px', height: '60px', margin: '0 auto 16px',
              borderRadius: '50%', border: '3px solid var(--glass-border)',
              borderTopColor: 'var(--color-primary)',
              animation: 'spin 0.8s linear infinite',
            }} />
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>Scanning your website...</h3>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '20px' }}>Checking accessibility, links, SSL, and performance</p>
            <div style={{
              height: '4px', background: 'rgba(255,255,255,0.06)',
              borderRadius: '2px', overflow: 'hidden', maxWidth: '300px', margin: '0 auto',
            }}>
              <div style={{
                height: '100%', background: 'var(--color-primary)',
                borderRadius: '2px', transition: 'width 300ms ease',
                width: `${Math.min(progress, 100)}%`,
              }} />
            </div>
          </Card>
        )}

        {/* Results */}
        {scanState === 'done' && (
          <>
            {/* Score */}
            <Card style={{ marginBottom: '24px', textAlign: 'center', padding: '32px' }}>
              <div style={{
                width: '80px', height: '80px', margin: '0 auto 16px',
                borderRadius: '50%',
                background: score >= 80 ? 'var(--color-success-muted)' : score >= 60 ? 'var(--color-warning-muted)' : 'var(--color-danger-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: `2px solid ${score >= 80 ? 'var(--color-success)' : score >= 60 ? 'var(--color-warning)' : 'var(--color-danger)'}`,
              }}>
                <span style={{ fontSize: '28px', fontWeight: 800, color: score >= 80 ? 'var(--color-success)' : score >= 60 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{grade}</span>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>Website Health Score: {score}/100</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
                {score >= 90 ? 'Your website is in great shape!' :
                 score >= 70 ? 'Your website is mostly healthy with a few areas to improve.' :
                 score >= 50 ? 'Your website has several issues that need attention.' :
                 'Your website has critical issues that should be addressed immediately.'}
              </p>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Badge variant="success" size="md">{passCount} Passed</Badge>
                {warnCount > 0 && <Badge variant="warning" size="md">{warnCount} Warnings</Badge>}
                {failCount > 0 && <Badge variant="danger" size="md">{failCount} Failed</Badge>}
              </div>
              {!backendAvailable && (
                <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '16px' }}>
                  This is a demonstration scan result. Connect the backend for real scanning.
                </p>
              )}
            </Card>

            {/* Individual results */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '32px' }}>
              {displayResults.map((result, i) => (
                <Card key={i} padding="sm" style={{ padding: '18px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: 'var(--radius-md)', flexShrink: 0,
                      background: result.status === 'pass' ? 'var(--color-success-muted)' : result.status === 'warning' ? 'var(--color-warning-muted)' : 'var(--color-danger-muted)',
                      color: result.status === 'pass' ? 'var(--color-success)' : result.status === 'warning' ? 'var(--color-warning)' : 'var(--color-danger)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {categoryIcons[result.category] || <Globe size={18} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <h3 style={{ fontSize: '14px', fontWeight: 500 }}>{result.name}</h3>
                        <Badge variant={result.status === 'pass' ? 'success' : result.status === 'warning' ? 'warning' : 'danger'} size="sm">
                          {result.status}
                        </Badge>
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>{result.detail}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* CTA */}
            <Card style={{ textAlign: 'center', padding: '32px', background: 'rgba(74,124,255,0.04)', borderColor: 'rgba(74,124,255,0.15)' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Want continuous protection?</h3>
              <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '20px', maxWidth: '400px', margin: '0 auto 20px' }}>
                LeadGuard monitors your website 24/7 and alerts you the moment something breaks.
              </p>
              <Button variant="primary" size="lg" onClick={() => navigate('/app')}>
                Start Free Trial <ArrowRight size={16} />
              </Button>
            </Card>
          </>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
