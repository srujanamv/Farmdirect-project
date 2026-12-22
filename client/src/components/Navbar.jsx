import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, cartCount, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            🌿
          </span>
          <span>
            Farm<strong>Direct</strong>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/products" onClick={closeMenu}>
            Marketplace
          </NavLink>
          <NavLink to="/compare" onClick={closeMenu}>
            Compare Prices
          </NavLink>

          {user && user.role === 'customer' && (
            <>
              <NavLink to="/cart" onClick={closeMenu}>
                Cart {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
              </NavLink>
              <NavLink to="/my-orders" onClick={closeMenu}>
                My Orders
              </NavLink>
            </>
          )}

          {user ? (
            <>
              <NavLink to={getDashboardPath()} onClick={closeMenu}>
                Dashboard
              </NavLink>
              <div className="nav-user">
                <span className="user-pill">
                  {user.name} <small>({user.role})</small>
                </span>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-outline btn-sm" onClick={closeMenu}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
