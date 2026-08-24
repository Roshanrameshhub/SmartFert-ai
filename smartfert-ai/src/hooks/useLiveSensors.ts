import { useEffect, useState } from 'react';
import { fetchSensorReading } from '../services/sensorService';
import type { SensorReading } from '../types';

export function useLiveSensors(intervalMs = 5000) {
  const [reading, setReading] = useState<SensorReading | null>(null);
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);

  useEffect(() => {
    let mounted = true;
    const poll = async () => {
      const r = await fetchSensorReading();
      if (mounted) {
        setReading(r);
        setSecondsSinceUpdate(0);
      }
    };
    poll();
    const dataTimer = setInterval(poll, intervalMs);
    const clockTimer = setInterval(() => setSecondsSinceUpdate((s) => s + 1), 1000);
    return () => {
      mounted = false;
      clearInterval(dataTimer);
      clearInterval(clockTimer);
    };
  }, [intervalMs]);

  return { reading, secondsSinceUpdate };
}
