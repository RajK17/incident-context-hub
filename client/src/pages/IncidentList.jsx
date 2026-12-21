import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Spinner from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useIncidents } from '../hooks/useIncidents.js';

function age(from) {
  const minutes = Math.floor((Date.now() - new Date(from)) / 60_000);
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

function Filters({ filters, onChange }) {
  const set = (name) => (event) => onChange({ ...filters, [name]: event.target.value, page: 1 });
  return (
    <div className="row">
      <select aria-label="Status" value={filters.status} onChange={set('status')}>
        <option value="">Any status</option>
        <option>open</option>
        <option>acknowledged</option>
        <option>resolved</option>
      </select>
      <select aria-label="Severity" value={filters.severity} onChange={set('severity')}>
        <option value="">Any severity</option>
        <option>critical</option>
        <option>high</option>
        <option>medium</option>
        <option>low</option>
      </select>
      <input
        aria-label="Search title"
        placeholder="Search title"
        value={filters.q}
        onChange={set('q')}
      />
    </div>
  );
}

function IncidentRow({ incident }) {
  return (
    <tr>
      <td data-label="Severity">
        <SeverityBadge severity={incident.severity} />
      </td>
      <td>
        <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
        {incident.unmapped && <span className="muted"> (unmapped service)</span>}
      </td>
      <td data-label="Status">
        <StatusBadge status={incident.status} />
      </td>
      <td data-label="Alerts">{incident.alertCount}</td>
      <td data-label="Age">{age(incident.firstAlertAt)}</td>
    </tr>
  );
}

function Pager({ meta, onPage }) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  return (
    <div className="row">
      <button type="button" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
        Previous
      </button>
      <span>
        Page {meta.page} of {pages}
      </span>
      <button type="button" disabled={meta.page >= pages} onClick={() => onPage(meta.page + 1)}>
        Next
      </button>
    </div>
  );
}

export default function IncidentList() {
  const [filters, setFilters] = useState({ status: '', severity: '', q: '', page: 1 });
  const { data, error, loading } = useIncidents(filters);

  return (
    <>
      <h1>Incidents</h1>
      <Filters filters={filters} onChange={setFilters} />
      <ErrorBanner message={error} />
      {loading && <Spinner />}
      {data?.data.length === 0 && (
        <EmptyState>
          No incidents match. Change the filters, or send alerts with the simulator.
        </EmptyState>
      )}
      {data?.data.length > 0 && (
        <>
          <table className="stack">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Title</th>
                <th>Status</th>
                <th>Alerts</th>
                <th>Age</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((incident) => (
                <IncidentRow key={incident._id} incident={incident} />
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => setFilters({ ...filters, page })} />
        </>
      )}
    </>
  );
}
