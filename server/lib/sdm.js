import { getAccessToken } from './oauth.js';

const SDM_BASE = 'https://smartdevicemanagement.googleapis.com/v1';

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

async function sdmFetch(pathOrUrl, options = {}) {
  const token = await getAccessToken();
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${SDM_BASE}${pathOrUrl}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const err = new Error(data?.error?.message || `SDM error ${res.status}`);
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export async function listThermostats() {
  const data = await sdmFetch(`/enterprises/${env('DEVICE_ACCESS_PROJECT_ID')}/devices`);
  const devices = data.devices || [];
  return devices.filter((d) => d.type === 'sdm.devices.types.THERMOSTAT');
}

function summarize(device) {
  const t = device.traits || {};
  const temp = t['sdm.devices.traits.Temperature'];
  const setpoint = t['sdm.devices.traits.ThermostatTemperatureSetpoint'];
  const modeTrait = t['sdm.devices.traits.ThermostatMode'];
  const humidity = t['sdm.devices.traits.Humidity'];
  return {
    name: device.name,
    ambientTemperatureCelsius: temp?.ambientTemperatureCelsius ?? null,
    ambientHumidityPercent: humidity?.ambientHumidityPercent ?? null,
    mode: modeTrait?.mode ?? 'OFF',
    availableModes: modeTrait?.availableModes ?? [],
    heatCelsius: setpoint?.heatCelsius ?? null,
    coolCelsius: setpoint?.coolCelsius ?? null,
  };
}

export async function getThermostat(deviceName) {
  const device = await sdmFetch(`/${deviceName}`);
  return summarize(device);
}

export async function getFirstThermostat() {
  const list = await listThermostats();
  if (!list.length) {
    const err = new Error('No Nest thermostats found on this Device Access project.');
    err.status = 404;
    throw err;
  }
  return summarize(list[0]);
}

export async function setSetpoint(deviceName, mode, targetCelsius) {
  let command;
  let params;
  switch (mode) {
    case 'HEAT':
      command = 'sdm.devices.commands.ThermostatTemperatureSetpoint.SetHeat';
      params = { heatCelsius: targetCelsius };
      break;
    case 'COOL':
      command = 'sdm.devices.commands.ThermostatTemperatureSetpoint.SetCool';
      params = { coolCelsius: targetCelsius };
      break;
    case 'HEATCOOL': {
      const deadband = 1.5;
      command = 'sdm.devices.commands.ThermostatTemperatureSetpoint.SetRange';
      params = {
        heatCelsius: targetCelsius - deadband,
        coolCelsius: targetCelsius + deadband,
      };
      break;
    }
    case 'OFF':
    default: {
      const err = new Error('Thermostat is OFF — cannot set setpoint.');
      err.status = 409;
      throw err;
    }
  }
  return sdmFetch(`/${deviceName}:executeCommand`, {
    method: 'POST',
    body: JSON.stringify({ command, params }),
  });
}
