import { apiRequest, DEMO_MODE } from './api';
import type { HardwareStatus } from '../types';

export async function fetchHardwareStatus(): Promise<HardwareStatus> {
  if (DEMO_MODE) {
    return { esp32Connected: true, servoReady: true, dispenserStandby: true };
  }
  try {
    return await apiRequest<HardwareStatus>('/api/hardware/status');
  } catch {
    return { esp32Connected: false, servoReady: false, dispenserStandby: false };
  }
}

export interface DispenseCommand {
  predictionId: string;
  fertilizerType?: string;
  applicationRateGrams?: number;
}

export interface DispenseResult {
  success: boolean;
  demo: boolean;
  message: string;
  status?: string;
}

export async function sendToDispenser(cmd: DispenseCommand): Promise<DispenseResult> {
  if (DEMO_MODE) {
    await new Promise((r) => setTimeout(r, 1800));
    return { success: true, demo: true, message: 'Simulated dispensing complete (no hardware connected).' };
  }
  try {
    const result = await apiRequest<DispenseResult & { status?: string }>('/api/dispenser/dispense', {
      method: 'POST',
      body: JSON.stringify({ prediction_id: cmd.predictionId }),
    });
    return {
      success: Boolean(result.success),
      demo: Boolean(result.demo),
      message: result.message,
      status: result.status,
    };
  } catch (err) {
    return {
      success: false,
      demo: false,
      message: err instanceof Error ? err.message : 'Could not reach the dispenser service.',
    };
  }
}
