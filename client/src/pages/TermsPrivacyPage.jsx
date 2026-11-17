import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PrivacyPolicyContent } from '../components/PrivacyPolicyContent';

export default function TermsPrivacyPage() {
  return (
    <section className="container page-stack">
      <div>
        <Link to="/" className="breadcrumb-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Return to Archive</span>
        </Link>
      </div>

      <article className="card legal-dossier page-stack">
        <h1>RA 10173 Data Privacy Notice &amp; Intellectual Property Policy</h1>
        <PrivacyPolicyContent />
      </article>
    </section>
  );
}
