import { useEffect, useState } from 'react';

const MIN_C = 9;
const MAX_C = 32;
const STEP = 0.5;

function round(n, step = 0.5) {
  return Math.round(n / step) * step;
}

function currentSetpointFor(state) {
  if (!state) return null;
  if (state.mode === 'HEAT') return state.heatCelsius;
  if (state.mode === 'COOL') return state.coolCelsius;
  if (state.mode === 'HEATCOOL') {
    if (state.heatCelsius != null && state.coolCelsius != null) {
      return (state.heatCelsius + state.coolCelsius) / 2;
    }
  }
  return null;
}

export default function Thermostat() {
  const [state, setState] = useState(null);
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    try {
      const res = await fetch('/api/thermostat');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load thermostat.');
      setState(data);
      const sp = currentSetpointFor(data);
      setTarget((prev) => (prev == null ? (sp != null ? round(sp) : 20) : prev));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, []);

  async function submit() {
    if (target == null) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/thermostat/setpoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetCelsius: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to set setpoint.');
      setState(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!state && !error) return <p className="muted">Loading thermostat…</p>;

  const ambient = state?.ambientTemperatureCelsius;
  const humidity = state?.ambientHumidityPercent;
  const mode = state?.mode ?? 'OFF';
  const disabled = mode === 'OFF' || submitting;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div>
          <p className="temp-large">
            {ambient != null ? round(ambient).toFixed(1) : '—'}<span style={{ fontSize: 24, marginLeft: 4 }}>°C</span>
          </p>
          {humidity != null && <p className="muted">{Math.round(humidity)}% humidity</p>}
        </div>
        <span className={`mode-badge ${mode}`}>{mode}</span>
      </div>

      <div className="setpoint-row">
        <button
          className="step-btn"
          onClick={() => setTarget((t) => Math.max(MIN_C, round((t ?? 20) - STEP)))}
          disabled={disabled}
          aria-label="Decrease"
        >−</button>
        <div className="target">
          {target != null ? `${target.toFixed(1)}°C` : '—'}
        </div>
        <button
          className="step-btn"
          onClick={() => setTarget((t) => Math.min(MAX_C, round((t ?? 20) + STEP)))}
          disabled={disabled}
          aria-label="Increase"
        >+</button>
      </div>

      <button className="primary" onClick={submit} disabled={disabled}>
        {submitting ? 'Setting…' : mode === 'OFF' ? 'Thermostat is OFF' : 'Set Temperature'}
      </button>

      {error && <div className="error">{error}</div>}
    </div>
  );
}
