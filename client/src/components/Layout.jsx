import { Link, Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>ArchivIT — Cavite State University (CEIT) Capstone Repository</span>
          <Link to="/terms">RA 10173 Privacy &amp; IP Policy</Link>
        </div>
      </footer>
    </div>
  );
}
