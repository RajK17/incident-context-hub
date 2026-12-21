import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import styles from '../styles/layout.module.css';

const initials = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className={styles.header}>
        <strong className={styles.brand}>Incident Context Hub</strong>
        <nav className={styles.nav}>
          <NavLink to="/">Incidents</NavLink>
          <NavLink to="/services">Services</NavLink>
        </nav>
        <div className={styles.profile}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(user.name)}
          </span>
          <span>
            <strong className={styles.name}>{user.name}</strong>
            <span className={styles.role}>{user.role}</span>
          </span>
        </div>
        <button type="button" className={styles.signOut} onClick={logout}>
          Sign out
        </button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
