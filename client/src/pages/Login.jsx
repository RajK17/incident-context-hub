import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { errorMessage } from '../api/client.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form);
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  return (
    <form onSubmit={submit} className="card narrow">
      <h1>Incident Context Hub</h1>
      <p className="muted">Sign in to see open incidents and their context.</p>
      <ErrorBanner message={error} />
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={change} required />
      </label>
      <label>
        Password
        <input name="password" type="password" value={form.password} onChange={change} required />
      </label>
      <button type="submit" disabled={busy}>
        Sign in
      </button>
      <p className="muted">
        Demo email: visitor@example.com
        <br />
        Demo password: Visitor-pass-2026
      </p>
    </form>
  );
}
