import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, FileCheck2, FolderKanban, LogOut, PlusCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const isStaff = user && (user.role === ROLES.FACULTY || user.role === ROLES.COORDINATOR);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <BookOpen size={20} />
          <span>ArchivIT CvSU</span>
        </Link>

        <nav className="nav-links">
          {isAuthenticated ? (
            <>
              <Link to="/" className="nav-link">
                Archive Explorer
              </Link>
              <Link to="/checker" className="nav-link">
                <FileCheck2 size={16} />
                <span>Duplicate Checker</span>
              </Link>
              <Link to="/submit" className="nav-link">
                <PlusCircle size={16} />
                <span>Submit Capstone</span>
              </Link>
              <Link to="/my-projects" className="nav-link">
                <FolderKanban size={16} />
                <span>My Projects</span>
              </Link>
              {isStaff && (
                <Link to="/coordinator-dash" className="nav-link">
                  <ShieldCheck size={16} />
                  <span>Coordinator Portal</span>
                </Link>
              )}
              <div className="nav-user">
                <span className="user-pill">
                  {user.fullName} ({user.role})
                </span>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register (@cvsu.edu.ph)
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
