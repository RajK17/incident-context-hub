import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import IncidentList from './pages/IncidentList.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Runbook from './pages/Runbook.jsx';
import ServiceDetail from './pages/ServiceDetail.jsx';
import Services from './pages/Services.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<IncidentList />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/runbooks/:name" element={<Runbook />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
