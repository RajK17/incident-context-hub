import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/index.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAsync } from '../hooks/useAsync.js';

export default function Services() {
  const { data, error, loading } = useAsync(api.services);
  const notice = useLocation().state?.notice;

  return (
    <>
      <h1>Services</h1>
      {notice && (
        <p role="status" className="success">
          {notice}
        </p>
      )}
      <ErrorBanner message={error} />
      {loading && <Spinner />}
      {data?.length === 0 && <EmptyState>No services yet.</EmptyState>}
      {data?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Tier</th>
              <th>Owner</th>
              <th>Runbook</th>
              <th>Depends on</th>
            </tr>
          </thead>
          <tbody>
            {data.map((service) => (
              <tr key={service._id}>
                <td>
                  <Link to={`/services/${service._id}`}>{service.displayName}</Link>
                </td>
                <td>{service.tier}</td>
                <td>{service.ownerUserId?.name ?? 'none'}</td>
                <td>
                  {service.runbookUrl ? (
                    <a href={service.runbookUrl} target="_blank" rel="noreferrer">
                      open
                    </a>
                  ) : (
                    'none'
                  )}
                </td>
                <td>{service.dependsOn.map((d) => d.name).join(', ') || 'nothing'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
