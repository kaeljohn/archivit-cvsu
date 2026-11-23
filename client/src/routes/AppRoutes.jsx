import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { ROLES } from '../utils/constants';

const ArchiveAnalyticsPage = lazy(() => import('../pages/ArchiveAnalyticsPage'));
const ArchiveExplorerPage = lazy(() => import('../pages/ArchiveExplorerPage'));
const AuthorDashboardPage = lazy(() => import('../pages/AuthorDashboardPage'));
const CapstoneDetailPage = lazy(() => import('../pages/CapstoneDetailPage'));
const CoordinatorPortalPage = lazy(() => import('../pages/CoordinatorPortalPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const ProposalCheckerPage = lazy(() => import('../pages/ProposalCheckerPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const SubmitEditCapstonePage = lazy(() => import('../pages/SubmitEditCapstonePage'));
const TermsPrivacyPage = lazy(() => import('../pages/TermsPrivacyPage'));

const ROUTE_TITLES = [
  { match: (p) => p === '/', title: 'Archive Explorer — ArchivIT' },
  { match: (p) => p === '/analytics', title: 'Research Trends & Topic Gaps — ArchivIT' },
  { match: (p) => p === '/checker', title: 'Proposal Duplicate Checker — ArchivIT' },
  { match: (p) => p === '/submit', title: 'Submit Capstone — ArchivIT' },
  { match: (p) => p.startsWith('/edit/'), title: 'Edit Capstone — ArchivIT' },
  { match: (p) => p.startsWith('/capstones/'), title: 'Capstone Dossier — ArchivIT' },
  { match: (p) => p === '/my-projects', title: 'My Projects — ArchivIT' },
  { match: (p) => p === '/coordinator-dash', title: 'Coordinator Portal — ArchivIT' },
  { match: (p) => p === '/login', title: 'Sign In — ArchivIT' },
  { match: (p) => p === '/register', title: 'Register — ArchivIT' },
  { match: (p) => p === '/terms', title: 'Privacy & IP Policy — ArchivIT' },
];

function PageSuspenseFallback() {
  return (
    <div className="container page-stack">
      <div className="card page-stack">
        <div className="skeleton-block skeleton-line-sm" />
        <div className="skeleton-block skeleton-panel" />
      </div>
    </div>
  );
}

export function AppRoutes() {
  const { pathname } = useLocation();

  useEffect(() => {
    const matched = ROUTE_TITLES.find((entry) => entry.match(pathname));
    document.title = matched ? matched.title : 'ArchivIT — CvSU CEIT Capstone Repository';
  }, [pathname]);

  return (
    <Suspense fallback={<PageSuspenseFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route element={<AuthShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route path="/terms" element={<TermsPrivacyPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<ArchiveExplorerPage />} />
            <Route path="/analytics" element={<ArchiveAnalyticsPage />} />
            <Route path="/checker" element={<ProposalCheckerPage />} />
            <Route path="/capstones/:id" element={<CapstoneDetailPage />} />
            <Route path="/submit" element={<SubmitEditCapstonePage />} />
            <Route path="/edit/:id" element={<SubmitEditCapstonePage />} />
            <Route path="/my-projects" element={<AuthorDashboardPage />} />

            <Route element={<RoleRoute allowedRoles={[ROLES.FACULTY, ROLES.COORDINATOR]} />}>
              <Route path="/coordinator-dash" element={<CoordinatorPortalPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
