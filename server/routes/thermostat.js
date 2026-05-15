import { Router } from 'express';
import { getFirstThermostat, getThermostat, setSetpoint } from '../lib/sdm.js';

const router = Router();

function sendError(res, err) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message });
}

router.get('/', async (_req, res) => {
  try {
    const summary = await getFirstThermostat();
    res.json(summary);
  } catch (e) {
    sendError(res, e);
  }
});

router.post('/setpoint', async (req, res) => {
  const { targetCelsius } = req.body || {};
  const target = Number(targetCelsius);
  if (!Number.isFinite(target) || target < 9 || target > 32) {
    return res.status(400).json({ error: 'targetCelsius must be a number between 9 and 32.' });
  }
  try {
    const current = await getFirstThermostat();
    await setSetpoint(current.name, current.mode, target);
    const updated = await getThermostat(current.name);
    res.json(updated);
  } catch (e) {
    sendError(res, e);
  }
});

export default router;
