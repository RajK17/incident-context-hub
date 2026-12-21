import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import styles from '../styles/layout.module.css';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className={styles.header}>
        <strong>Incident Context Hub</strong>
        <nav className={styles.nav}>
          <NavLink to="/">Incidents</NavLink>
          <NavLink to="/services">Services</NavLink>
        </nav>
        <span className={styles.user}>
          {user.name} ({user.role})
        </span>
        <button type="button" onClick={logout}>
          Sign out
        </button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
