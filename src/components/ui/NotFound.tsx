import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '100px 20px' }}>
      <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)', marginBottom: '8px' }}>404</p>
      <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>This page doesn't exist</h1>
      <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '24px' }}>
        The link may be old or mistyped.
      </p>
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link className="lg-button" to="/app">Go to dashboard</Link>
        <Link className="lg-button" to="/">Home page</Link>
      </div>
    </div>
  );
}
