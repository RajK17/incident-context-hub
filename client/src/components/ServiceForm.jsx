import { useState } from 'react';
import { errorMessage } from '../api/client.js';
import { api } from '../api/index.js';
import styles from '../styles/detail.module.css';
import ErrorBanner from './ErrorBanner.jsx';

/** Admin-only editor. The server enforces the role; hiding the form is just for clarity. */
export default function ServiceForm({ service, allServices, onSaved }) {
  const [runbookUrl, setRunbookUrl] = useState(service.runbookUrl);
  const [tier, setTier] = useState(service.tier);
  const [dependsOn, setDependsOn] = useState(service.dependsOn.map((d) => d._id));
  const [error, setError] = useState(null);

  const toggle = (id) =>
    setDependsOn((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  async function submit(event) {
    event.preventDefault();
    setError(null);
    try {
      await api.updateService(service._id, { runbookUrl, tier: Number(tier), dependsOn });
      onSaved();
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>Edit service</h2>
      <ErrorBanner message={error} />
      <label>
        Runbook URL
        <input type="url" value={runbookUrl} onChange={(e) => setRunbookUrl(e.target.value)} />
      </label>
      <label>
        Tier
        <select value={tier} onChange={(e) => setTier(e.target.value)}>
          <option>1</option>
          <option>2</option>
          <option>3</option>
        </select>
      </label>
      <fieldset className={styles.checks}>
        <legend>Depends on</legend>
        {allServices
          .filter((other) => other._id !== service._id)
          .map((other) => (
            <label key={other._id}>
              <input
                type="checkbox"
                checked={dependsOn.includes(other._id)}
                onChange={() => toggle(other._id)}
              />
              {other.name}
            </label>
          ))}
      </fieldset>
      <button type="submit">Save</button>
    </form>
  );
}
