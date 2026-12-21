import { useCallback } from 'react';
import { api } from '../api/index.js';
import styles from '../styles/detail.module.css';
import { useAsync } from '../hooks/useAsync.js';
import CopyContextButton from './CopyContextButton.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import Spinner from './Spinner.jsx';

export default function ContextPreview({ incidentId }) {
  const load = useCallback(() => api.context(incidentId), [incidentId]);
  const { data, error, loading } = useAsync(load);

  if (loading) return <Spinner />;
  if (!data) return <ErrorBanner message={error} />;
  return (
    <>
      <p>
        {data.tokenEstimate} of {data.budget} tokens, {data.reductionPercent}% smaller than the raw
        records (about {data.rawTokenEstimate}). {data.omittedCount} items left out.
      </p>
      <CopyContextButton incidentId={incidentId} />
      <table className="stack">
        <thead>
          <tr>
            <th className={styles.score}>Score</th>
            <th>Type</th>
            <th>Detail</th>
            <th>Why included</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, index) => (
            <tr key={index}>
              <td className={styles.score} data-label="Score">
                {item.score.toFixed(2)}
              </td>
              <td className={styles.type}>{item.type.replace('_', ' ')}</td>
              <td>{item.text}</td>
              <td className="muted" data-label="Why">
                {item.reason}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
