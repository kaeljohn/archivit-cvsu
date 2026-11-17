export function PrivacyPolicyContent() {
  return (
    <div className="policy-clauses">
      <p>
        ArchivIT is an optional, community-maintained capstone portal for Cavite State University
        (CvSU CEIT) students, faculty advisers, and coordinators holding verified{' '}
        <code>@cvsu.edu.ph</code> accounts. It has no official affiliation with the Cavite State
        University Library and does not archive past university library theses.
      </p>

      <div>
        <h3>1. Data Privacy Act of 2012 (RA 10173)</h3>
        <p>
          Personal identifiers (full name, university ID, CvSU email, and department) are collected
          solely for academic attribution, similarity checking, and access-control audit logging.
          Passwords are hashed using bcrypt, and sessions rely on HttpOnly signed cookies.
        </p>
      </div>

      <div>
        <h3>2. Intellectual Property &amp; Manuscript Governance</h3>
        <p>
          Authors retain intellectual property rights over voluntarily deposited manuscripts. Using
          the 3-tier visibility controls (<code>ABSTRACT_ONLY</code>, <code>REQUEST_ACCESS</code>,{' '}
          <code>PUBLIC_ARCHIVE</code>), authors control whether verified CvSU users see only the
          front pages through the abstract or can stream the full PDF manuscript stored inside the
          portal&apos;s private GitHub storage vault.
        </p>
      </div>

      <div>
        <h3>3. Non-Plagiarism Attestation</h3>
        <p>
          Users requesting full-text manuscript access agree to cite CvSU authors properly and
          refrain from unauthorized redistribution or plagiarism.
        </p>
      </div>
    </div>
  );
}
