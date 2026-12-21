import { useState } from 'react';
import { useParams } from 'react-router-dom';
import ContextPreview from '../components/ContextPreview.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Timeline from '../components/Timeline.jsx';
import { useIncident } from '../hooks/useIncident.js';

function NoteForm({ onAdd }) {
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (await onAdd(message)) setMessage('');
  }

  return (
    <form onSubmit={submit} className="row">
      <input
        aria-label="Note"
        placeholder="Add a note"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={2000}
        required
      />
      <button type="submit">Add note</button>
    </form>
  );
}

function AlertTable({ alerts }) {
  return (
    <table>
      <tbody>
        {alerts.slice(0, 20).map((alert) => (
          <tr key={alert._id}>
            <td>{new Date(alert.receivedAt).toLocaleTimeString()}</td>
            <td>
              <SeverityBadge severity={alert.severity} />
            </td>
            <td>{alert.summary || alert.alertName}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  const { data: incident, error, loading, act, addNote, actionError } = useIncident(id);

  if (loading) return <Spinner />;
  if (!incident) return <ErrorBanner message={error} />;

  return (
    <>
      <h1>{incident.title}</h1>
      <div className="row">
        <SeverityBadge severity={incident.severity} />
        <StatusBadge status={incident.status} />
        <span>{incident.alertCount} alerts</span>
        <span>Assignee: {incident.assigneeUserId?.name ?? 'none'}</span>
        <span>Escalation level {incident.escalationLevel}</span>
      </div>
      <ErrorBanner message={actionError} />
      <div className="row">
        <button
          type="button"
          disabled={incident.status !== 'open'}
          onClick={() => act('acknowledge')}
        >
          Acknowledge
        </button>
        <button
          type="button"
          disabled={incident.status === 'resolved'}
          onClick={() => act('resolve')}
        >
          Resolve
        </button>
      </div>
      <h2>Context bundle</h2>
      {/* Remounting on a new timeline entry refetches the bundle. */}
      <ContextPreview key={incident.timeline.length} incidentId={id} />
      <h2>Timeline</h2>
      <Timeline events={incident.timeline} />
      <NoteForm onAdd={addNote} />
      <h2>Latest alerts</h2>
      <AlertTable alerts={incident.alerts} />
    </>
  );
}
