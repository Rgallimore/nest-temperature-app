import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRouter from './routes/auth.js';
import thermostatRouter from './routes/thermostat.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/thermostat', thermostatRouter);

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`Nest control server listening on http://localhost:${PORT}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log('Dev: open http://localhost:3000 (Vite proxies /api to this server).');
  }
});
