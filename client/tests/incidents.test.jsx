import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { api } from '../src/api/index.js';
import IncidentDetail from '../src/pages/IncidentDetail.jsx';
import IncidentList from '../src/pages/IncidentList.jsx';

jest.mock('../src/api/index.js', () => ({
  api: {
    incidents: jest.fn(),
    incident: jest.fn(),
    acknowledge: jest.fn(),
    context: jest.fn(),
  },
}));

const incident = {
  _id: '1',
  title: 'High Latency on payments-api',
  severity: 'critical',
  status: 'open',
  alertCount: 30,
  firstAlertAt: new Date().toISOString(),
  escalationLevel: 0,
  alerts: [],
  timeline: [],
};

const renderAt = (path, route, element) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={route} element={element} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  api.context.mockResolvedValue({ items: [], tokenEstimate: 0, budget: 1500 });
});

it('lists incidents with badges and alert count', async () => {
  api.incidents.mockResolvedValue({ data: [incident], meta: { page: 1, limit: 20, total: 1 } });
  renderAt('/', '/', <IncidentList />);
  expect(await screen.findByRole('link', { name: incident.title })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: 'critical' })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: '30' })).toBeInTheDocument();
});

it('disables actions that are not legal for a resolved incident', async () => {
  api.incident.mockResolvedValue({ ...incident, status: 'resolved' });
  renderAt('/incidents/1', '/incidents/:id', <IncidentDetail />);
  expect(await screen.findByRole('button', { name: 'Acknowledge' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Resolve' })).toBeDisabled();
});

it('rolls back an optimistic acknowledge when the server refuses', async () => {
  let refuse;
  // The refetch never answers, so only the rollback can restore the old status.
  api.incident.mockResolvedValueOnce(incident).mockReturnValue(new Promise(() => {}));
  api.acknowledge.mockReturnValue(new Promise((_resolve, reject) => (refuse = reject)));
  renderAt('/incidents/1', '/incidents/:id', <IncidentDetail />);

  fireEvent.click(await screen.findByRole('button', { name: 'Acknowledge' }));
  expect(screen.getByText('acknowledged')).toBeInTheDocument();

  refuse({ response: { data: { error: { message: 'Cannot change resolved to acknowledged' } } } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot change');
  await waitFor(() => expect(screen.getByText('open')).toBeInTheDocument());
});

it('reloads the context bundle after the incident changes', async () => {
  const note = { _id: 'e1', at: new Date().toISOString(), message: 'Incident acknowledged' };
  api.incident
    .mockResolvedValueOnce(incident)
    .mockResolvedValue({ ...incident, status: 'acknowledged', timeline: [note] });
  api.acknowledge.mockResolvedValue({});
  api.context.mockClear();
  renderAt('/incidents/1', '/incidents/:id', <IncidentDetail />);

  fireEvent.click(await screen.findByRole('button', { name: 'Acknowledge' }));
  await waitFor(() => expect(api.context).toHaveBeenCalledTimes(2));
});
