import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import styles from '../styles/runbook.module.css';
import { RUNBOOKS } from './runbooks.js';

export default function Runbook() {
  const { name } = useParams();
  const steps = RUNBOOKS[name];

  return (
    <>
      <h1>Runbook: {name}</h1>
      {steps ? (
        <ol className={`card ${styles.steps}`}>
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      ) : (
        <EmptyState>No runbook has been written for this service.</EmptyState>
      )}
      <Link to="/services">Back to services</Link>
    </>
  );
}
