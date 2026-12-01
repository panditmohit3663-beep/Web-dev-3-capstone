import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  hod: 'HOD',
  teacher: 'Teacher',
  student: 'Student',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">ST</span>
          <div>
            <span className="brand-name">SyllabusTrack</span>
            <span className="brand-tagline">Coverage &amp; Exam Revision Tracker</span>
          </div>
        </Link>

        {user && (
          <div className="navbar-user">
            <div className="user-chip">
              <span className={`role-badge role-badge--${user.role}`}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
              <div className="user-details">
                <span className="user-name">{user.name}</span>
                <span className="user-dept">{user.department || 'Computer Science'}</span>
              </div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
