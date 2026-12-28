import { Component, type ErrorInfo, type ReactNode } from "react";
import { Glass } from "./Glass";

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("NovaLife screen crashed:", error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Glass role="alert" style={{ maxWidth: 520, margin: "10vh auto" }}>
        <h2 className="section-title">Something went wrong on this screen</h2>
        <p className="page-sub">Your data is stored safely in this browser. Reload to try again.</p>
        <p style={{ marginTop: 16 }}>
          <button className="btn btn--primary" onClick={() => window.location.reload()}>Reload</button>
        </p>
      </Glass>
    );
  }
}
