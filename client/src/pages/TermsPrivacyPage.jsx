export default function TermsPrivacyPage() {
  return (
    <section className="container page-stack">
      <div className="card page-stack">
        <h1>RA 10173 Data Privacy Notice &amp; Intellectual Property Policy</h1>
        <p>
          ArchivIT operates strictly for Cavite State University (CvSU CEIT) students, faculty
          advisers, and research coordinators holding verified <code>@cvsu.edu.ph</code> accounts.
        </p>

        <h3>1. Data Privacy Act of 2012 (RA 10173)</h3>
        <p>
          Personal identifiers (full name, university ID, institutional email, and department) are
          collected solely for academic attribution, similarity checking, and access-control audit
          logging. Passwords are hashed using bcrypt, and sessions rely on HttpOnly signed cookies.
        </p>

        <h3>2. Intellectual Property &amp; Manuscript Governance</h3>
        <p>
          Authors retain intellectual property rights over deposited manuscripts. Using the 3-tier
          visibility controls (<code>ABSTRACT_ONLY</code>, <code>REQUEST_ACCESS</code>,{' '}
          <code>PUBLIC_ARCHIVE</code>), authors control who can stream PDF manuscripts stored inside
          the university&apos;s private GitHub vault.
        </p>

        <h3>3. Non-Plagiarism Attestation</h3>
        <p>
          Users requesting full-text manuscript access agree to cite CvSU authors properly and
          refrain from unauthorized redistribution or plagiarism.
        </p>
      </div>
    </section>
  );
}
