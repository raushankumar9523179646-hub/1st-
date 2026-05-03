import React from 'react';
import { Bell, Compass, LogOut, PenSquare, UserCircle2 } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import { useNotifications } from '../../context/NotificationContext.jsx';
import Button from '../ui/Button.jsx';

const navLinkClassName = ({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`;

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const badge = unreadCount > 99 ? '99+' : unreadCount;

  return (
    <header className="glass-navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-dot" aria-hidden />
          <span className="navbar-brand-text">
            <strong>Story Platform</strong>
            <span className="muted">social timeline workspace</span>
          </span>
        </Link>

        <nav className="topbar-nav">
          <NavLink to="/" end className={navLinkClassName}>Home</NavLink>
          <NavLink to="/trending" className={navLinkClassName}>Trending</NavLink>
          <NavLink to="/discover" className={navLinkClassName}>Discover</NavLink>
          {isAuthenticated && <NavLink to="/create" className={navLinkClassName}>Create</NavLink>}
        </nav>

        <div className="topbar-actions">
          {isAuthenticated ? (
            <>
              {user ? (
                <span className="chip topbar-user" title={user.email}>{user.name}</span>
              ) : null}
              <NavLink
                to="/notifications"
                className="icon-link icon-link-badge"
                aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
              >
                <Bell size={18} />
                {unreadCount > 0 ? (
                  <span className="nav-badge" aria-hidden>{badge}</span>
                ) : null}
              </NavLink>
              <NavLink to="/profile" className="icon-link" aria-label="Profile">
                <UserCircle2 size={18} />
              </NavLink>
              <Button variant="ghost" onClick={logout}>
                <LogOut size={16} />
                <span className="btn-label">Sign out</span>
              </Button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="icon-link" aria-label="Explore auth">
                <Compass size={18} />
              </NavLink>
              <NavLink to="/signup">
                <Button>
                  <PenSquare size={16} />
                  Join now
                </Button>
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
