import styles from '../styles/badge.module.css';

export default function StatusBadge({ status }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{status}</span>;
}
