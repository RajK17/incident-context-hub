import EmptyState from './EmptyState.jsx';

export default function Timeline({ events }) {
  if (events.length === 0) return <EmptyState>No history yet.</EmptyState>;
  return (
    <ol>
      {events.map((event) => (
        <li key={event._id}>
          <time className="muted">{new Date(event.at).toLocaleTimeString()}</time> {event.message}
          {event.actorId && <span className="muted"> · {event.actorId.name}</span>}
        </li>
      ))}
    </ol>
  );
}
