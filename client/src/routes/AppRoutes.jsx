import { Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { ROLES } from '../utils/constants';

import ArchiveExplorerPage from '../pages/ArchiveExplorerPage';
import AuthorDashboardPage from '../pages/AuthorDashboardPage';
import CapstoneDetailPage from '../pages/CapstoneDetailPage';
import CoordinatorPortalPage from '../pages/CoordinatorPortalPage';
import LoginPage from '../pages/LoginPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProposalCheckerPage from '../pages/ProposalCheckerPage';
import RegisterPage from '../pages/RegisterPage';
import SubmitEditCapstonePage from '../pages/SubmitEditCapstonePage';
import TermsPrivacyPage from '../pages/TermsPrivacyPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/terms" element={<TermsPrivacyPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<ArchiveExplorerPage />} />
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
  );
}
