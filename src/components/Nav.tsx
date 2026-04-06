import { Link, NavLink, useLocation } from 'react-router-dom';
import { getToken, logOutToken } from '../utils/func.inc';
import { useEffect, useState } from 'react';
import logo from '../assets/Logo.png';

export default function Nav() {
  const token: any = getToken();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { document.body.style.overflow = ''; }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleMenu = () => setOpen(p => !p);
  const toggleLogOutMenu = () => { logOutToken(); toggleMenu(); };

  const onBackdropClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.target === e.currentTarget) setOpen(false);
  };

  return (
    <nav className="site">
      <div className="container nav-wrap">
        <NavLink className="brand flex items-center gap-2" to="/">
          <img src={logo} alt="SAI-CRS - Socially Active Intelligence powered by Capital Retrieval Systems" className="logo-bg-White" />
        </NavLink>

        {!open ? (
          <div className="sidebar-toggle pointer" onClick={toggleMenu}>☰</div>
        ) : null}

        <div className={`menu ${open ? '' : 'none'}`} onClick={onBackdropClick}>
          <div className="links">
            <div className="sidebar-toggle pointer" onClick={toggleMenu}>✕</div>
            <NavLink to="/" onClick={toggleMenu}>Home</NavLink>
            <NavLink to="/how-it-works" onClick={toggleMenu}>How it works</NavLink>
            <NavLink to="/features" onClick={toggleMenu}>Features</NavLink>
            <NavLink to="/contact" onClick={toggleMenu}>Contact</NavLink>

            {!token && <Link className="btn ghost" to="/login" onClick={toggleMenu}>Log in</Link>}
            {token && <button className="btn ghost pointer" onClick={toggleLogOutMenu}>Log out</button>}
            <Link className="btn primary" to="/dashboard" onClick={toggleMenu}>Launch App</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}