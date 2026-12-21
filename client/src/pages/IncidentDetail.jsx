import { useState } from 'react';
import { useParams } from 'react-router-dom';
import ContextPreview from '../components/ContextPreview.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Timeline from '../components/Timeline.jsx';
import { useIncident } from '../hooks/useIncident.js';
import styles from '../styles/detail.module.css';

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

function AlertTable({ alerts, total }) {
  return (
    <>
      <p className="muted">
        Showing {Math.min(alerts.length, 20)} of {total}.
      </p>
      <table className="stack">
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
    </>
  );
}

function Facts({ incident }) {
  return (
    <dl className={styles.facts}>
      <dt>Service</dt>
      <dd>{incident.serviceName}</dd>
      <dt>Alerts</dt>
      <dd>{incident.alertCount}</dd>
      <dt>Assignee</dt>
      <dd>{incident.assigneeUserId?.name ?? 'none'}</dd>
      <dt>Escalation level</dt>
      <dd>{incident.escalationLevel}</dd>
      <dt>Started</dt>
      <dd>{new Date(incident.firstAlertAt).toLocaleString()}</dd>
    </dl>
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
      </div>
      <ErrorBanner message={actionError} />
      <div className={`row ${styles.actions}`}>
        <button
          type="button"
          className="primary"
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
      <div className={styles.columns}>
        <section>
          <h2>Context bundle</h2>
          <ContextPreview key={incident.timeline.length} incidentId={id} />
          <h2>Latest alerts</h2>
          <AlertTable alerts={incident.alerts} total={incident.alertCount} />
        </section>
        <aside>
          <h2>Details</h2>
          <Facts incident={incident} />
          <h2>Timeline</h2>
          <Timeline events={incident.timeline} />
          <NoteForm onAdd={addNote} />
        </aside>
      </div>
    </>
  );
}
