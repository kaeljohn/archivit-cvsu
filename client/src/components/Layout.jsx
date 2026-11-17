import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';

export function Layout() {
  const [policyOpen, setPolicyOpen] = useState(false);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="main-content">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-meta">
            <img
              src="/cvsu-seal.png"
              alt="Cavite State University Seal"
              className="footer-seal"
              width="20"
              height="20"
            />
            <strong>ArchivIT</strong>
            <span aria-hidden="true">·</span>
            <span>
              Optional community-maintained CEIT directory (no affiliation with the CvSU University
              Library)
            </span>
          </div>
          <button type="button" className="link-btn" onClick={() => setPolicyOpen(true)}>
            RA 10173 Privacy &amp; IP Policy
          </button>
        </div>
      </footer>

      <PrivacyPolicyModal isOpen={policyOpen} onClose={() => setPolicyOpen(false)} />
    </div>
  );
}
