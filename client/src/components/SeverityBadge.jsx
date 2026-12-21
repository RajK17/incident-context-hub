import styles from '../styles/badge.module.css';

export default function SeverityBadge({ severity }) {
  return <span className={`${styles.badge} ${styles[severity]}`}>{severity}</span>;
}
