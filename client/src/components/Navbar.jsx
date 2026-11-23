import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  FileCheck2,
  FolderKanban,
  Library,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';

export function Navbar() {
  const { user, actionCounts, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isStaff = user && (user.role === ROLES.FACULTY || user.role === ROLES.COORDINATOR);
  const incomingCount = actionCounts?.incomingRequests || 0;
  const staffActionCount =
    (actionCounts?.pendingCapstones || 0) + (actionCounts?.fallbackRequests || 0);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img
            src="/cvsu-seal.png"
            alt=""
            className="brand-seal-img"
            width="24"
            height="24"
            aria-hidden="true"
          />
          <span className="brand-name">ArchivIT</span>
        </Link>

        {isAuthenticated && (
          <>
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>

            <nav
              id="primary-navigation"
              aria-label="Primary navigation"
              className={`nav-links${menuOpen ? ' is-open' : ''}`}
            >
              <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                <Library size={15} aria-hidden="true" />
                <span>Archive Explorer</span>
              </NavLink>
              <NavLink to="/analytics" className="nav-link" onClick={closeMenu}>
                <BarChart3 size={15} aria-hidden="true" />
                <span>Trends</span>
              </NavLink>
              <NavLink to="/checker" className="nav-link" onClick={closeMenu}>
                <FileCheck2 size={15} aria-hidden="true" />
                <span>Duplicate Checker</span>
              </NavLink>
              <NavLink to="/submit" className="nav-link" onClick={closeMenu}>
                <PlusCircle size={15} aria-hidden="true" />
                <span>Submit Capstone</span>
              </NavLink>
              <NavLink to="/my-projects" className="nav-link" onClick={closeMenu}>
                <FolderKanban size={15} aria-hidden="true" />
                <span>My Projects</span>
                {incomingCount > 0 && (
                  <span className="nav-count-badge mono-metric" aria-label={`${incomingCount} pending incoming requests`}>
                    {incomingCount}
                  </span>
                )}
              </NavLink>
              {isStaff && (
                <NavLink to="/coordinator-dash" className="nav-link" onClick={closeMenu}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Coordinator Portal</span>
                  {staffActionCount > 0 && (
                    <span className="nav-count-badge mono-metric" aria-label={`${staffActionCount} pending coordinator items`}>
                      {staffActionCount}
                    </span>
                  )}
                </NavLink>
              )}

              <div className="nav-user">
                <div className="user-identity">
                  <span className="user-name" title={user.fullName}>
                    {user.fullName}
                  </span>
                  <span className="role-tag">{user.role}</span>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  <LogOut size={14} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
