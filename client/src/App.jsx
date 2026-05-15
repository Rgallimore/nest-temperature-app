import { useEffect, useState } from 'react';
import Thermostat from './components/Thermostat.jsx';

export default function App() {
  const [status, setStatus] = useState({ loading: true, authenticated: false });

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => setStatus({ loading: false, authenticated: d.authenticated }))
      .catch(() => setStatus({ loading: false, authenticated: false }));
  }, []);

  if (status.loading) {
    return <div className="app"><p className="muted">Loading…</p></div>;
  }

  if (!status.authenticated) {
    return (
      <div className="app">
        <h1>Nest Control</h1>
        <p className="muted" style={{ marginBottom: 20 }}>
          Connect your Google account to control your Nest thermostat.
        </p>
        <button className="primary" onClick={() => { window.location.href = '/api/auth/login'; }}>
          Connect Nest
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <h1>Nest Control</h1>
      <Thermostat />
    </div>
  );
}
