import styles from '../styles/detail.module.css';
import EmptyState from './EmptyState.jsx';

export default function Timeline({ events }) {
  if (events.length === 0) return <EmptyState>No history yet.</EmptyState>;
  return (
    <ol className={styles.timeline}>
      {events.map((event) => (
        <li key={event._id}>
          <time>{new Date(event.at).toLocaleString()}</time>
          {event.message}
          {event.actorId && <span className="muted"> · {event.actorId.name}</span>}
        </li>
      ))}
    </ol>
  );
}
