import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="container auth-container">
      <div className="card auth-card">
        <h1>404 — Page Not Found</h1>
        <p className="muted">The requested ArchivIT route does not exist.</p>
        <Link to="/" className="btn btn-primary">
          Return to Archive Explorer
        </Link>
      </div>
    </section>
  );
}
