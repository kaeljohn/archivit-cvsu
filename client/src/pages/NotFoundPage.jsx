import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <section className="container auth-container">
      <div className="card auth-card">
        <div className="auth-header">
          <h1>404 — Page Not Found</h1>
          <p className="muted">The requested ArchivIT repository route does not exist.</p>
        </div>
        <div>
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Return to Archive Explorer</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
