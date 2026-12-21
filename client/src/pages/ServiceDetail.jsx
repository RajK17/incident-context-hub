import { useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/index.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import ServiceForm from '../components/ServiceForm.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';

function ServiceLinks({ items, idKey, empty }) {
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul>
      {items.map((item) => (
        <li key={item[idKey]}>
          <Link to={`/services/${item[idKey]}`}>{item.name}</Link> (tier {item.tier}
          {item.depth ? `, ${item.depth} away` : ''})
        </li>
      ))}
    </ul>
  );
}

function Deploys({ deploys }) {
  if (deploys.length === 0) return <EmptyState>No deploys recorded.</EmptyState>;
  return (
    <ul>
      {deploys.map((deploy) => (
        <li key={deploy._id}>
          {deploy.version} ({deploy.commitSha}) by {deploy.author},{' '}
          {new Date(deploy.deployedAt).toLocaleString()}, {deploy.status}
        </li>
      ))}
    </ul>
  );
}

export default function ServiceDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(async () => {
    const [service, impact, deploys, all] = await Promise.all([
      api.service(id),
      api.impact(id),
      api.deploys(id),
      api.services(),
    ]);
    return { service, impact, deploys, all };
  }, [id]);
  const { data, error, loading } = useAsync(load);
  const onSaved = () =>
    navigate('/services', { state: { notice: `Changes to ${data.service.displayName} saved.` } });

  if (loading) return <Spinner />;
  if (!data) return <ErrorBanner message={error} />;
  const { service, impact, deploys, all } = data;

  return (
    <>
      <h1>{service.displayName}</h1>
      <p>
        Tier {service.tier} · Team {service.teamId?.name ?? 'none'} · Owner{' '}
        {service.ownerUserId?.name ?? 'none'}
      </p>
      <p>
        Runbook:{' '}
        {service.runbookUrl ? (
          <a href={service.runbookUrl} target="_blank" rel="noreferrer">
            {service.runbookUrl}
          </a>
        ) : (
          'none'
        )}
      </p>
      <h2>Depends on</h2>
      <ServiceLinks items={service.dependsOn} idKey="_id" empty="Nothing." />
      <h2>Blast radius</h2>
      <ServiceLinks items={impact} idKey="id" empty="No service depends on this one." />
      <h2>Recent deploys</h2>
      <Deploys deploys={deploys} />
      {user.role === 'admin' && (
        <ServiceForm key={service._id} service={service} allServices={all} onSaved={onSaved} />
      )}
    </>
  );
}
