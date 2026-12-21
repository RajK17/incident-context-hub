import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { api } from '../src/api/index.js';
import ServiceDetail from '../src/pages/ServiceDetail.jsx';
import Services from '../src/pages/Services.jsx';

jest.mock('../src/api/index.js', () => ({
  api: {
    service: jest.fn(),
    services: jest.fn(),
    impact: jest.fn(),
    deploys: jest.fn(),
    updateService: jest.fn(),
  },
}));
jest.mock('../src/context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { role: 'admin' } }),
}));

const service = {
  _id: '1',
  name: 'checkout-web',
  displayName: 'Checkout Web',
  tier: 1,
  runbookUrl: '',
  dependsOn: [],
};

it('returns to the services page with a confirmation after saving', async () => {
  api.service.mockResolvedValue(service);
  api.services.mockResolvedValue([service]);
  api.impact.mockResolvedValue([]);
  api.deploys.mockResolvedValue([]);
  api.updateService.mockResolvedValue(service);
  render(
    <MemoryRouter initialEntries={['/services/1']}>
      <Routes>
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ServiceDetail />} />
      </Routes>
    </MemoryRouter>,
  );

  fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Changes to Checkout Web saved.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Services' })).toBeInTheDocument();
});
