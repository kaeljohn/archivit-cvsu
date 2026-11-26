import { Suspense } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

function AuthFormFallback() {
  return (
    <div className="auth-card-body" aria-busy="true">
      <div className="skeleton-block skeleton-title" />
      <div className="skeleton-block skeleton-line-md" />
      <div className="skeleton-block skeleton-panel" />
    </div>
  );
}

export function AuthShell() {
  const { isAuthenticated, isVerified, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <section className="container auth-page-wrap">
        <div className="auth-split-shell">
          <div className="auth-form-panel">
            <AuthFormFallback />
          </div>
        </div>
      </section>
    );
  }

  if (isAuthenticated && isVerified) {
    const requestedPath = location.state?.from?.pathname;
    const redirectTo =
      requestedPath && requestedPath !== '/login' && requestedPath !== '/register'
        ? requestedPath
        : '/';
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <section className="container auth-page-wrap">
      <div className="auth-split-shell">
        <aside className="auth-brand-panel" aria-label="ArchivIT Community Directory Overview">
          <div className="auth-brand-top">
            <div className="auth-seal-frame">
              <img
                src="/cvsu-seal.png"
                alt="Cavite State University Seal"
                className="auth-seal-img"
                width="82"
                height="82"
              />
            </div>

            <div>
              <h2 className="auth-panel-title">CEIT Community Capstone Directory</h2>
              <p className="auth-panel-desc">
                An optional, community-maintained capstone portal for CvSU CEIT students and
                faculty to share abstracts, run TF-IDF duplicate checks, and manage manuscript
                access.
              </p>
            </div>
          </div>

          <p className="auth-scope-note">
            Restricted to verified <code>@cvsu.edu.ph</code> accounts. Not affiliated with the CvSU
            University Library; past library theses are outside scope.
          </p>
        </aside>

        <div className="auth-form-panel">
          <nav className="auth-mode-tabs" aria-label="Account access mode">
            <NavLink to="/login" className="auth-mode-tab">
              Sign In
            </NavLink>
            <NavLink to="/register" className="auth-mode-tab">
              Create Account
            </NavLink>
          </nav>

          <Suspense fallback={<AuthFormFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
