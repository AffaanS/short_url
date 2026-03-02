import { Component, type ReactNode } from "react";
import { Routes, Route, Link } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import LinkForm from "./pages/LinkForm";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      const err = this.state.error;
      const message =
        (err as Error & { response?: { data?: { message?: string } } })
          .response?.data?.message ?? err.message;
      return (
        <div className="error-boundary" role="alert">
          <h1>Something went wrong</h1>
          <p>{message}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => this.setState({ error: null })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <nav className="navbar">
        <Link to="/" className="nav-brand">
          🔗 URL Shortener
        </Link>
        <div className="nav-links">
          <Link to="/">Dashboard</Link>
          <Link to="/create" className="btn-primary btn-sm">
            + Create Link
          </Link>
        </div>
      </nav>
      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/create" element={<LinkForm />} />
        </Routes>
      </main>
    </ErrorBoundary>
  );
}
