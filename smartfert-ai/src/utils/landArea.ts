/** Land-area helpers shared by Farm Input / Prediction (demo fallback only). */

export type LandUnit = 'm2' | 'acre' | 'hectare' | 'cent';

export const LAND_UNITS: { value: LandUnit; label: string }[] = [
  { value: 'm2', label: 'm²' },
  { value: 'acre', label: 'Acres' },
  { value: 'hectare', label: 'Hectares' },
  { value: 'cent', label: 'Cents' },
];

const HA_PER_UNIT: Record<LandUnit, number> = {
  hectare: 1,
  acre: 0.404686,
  m2: 0.0001,
  cent: 0.0040468564224,
};

export function landUnitLabel(unit: LandUnit | string): string {
  return LAND_UNITS.find((u) => u.value === unit)?.label ?? String(unit);
}

export function toHectares(landSize: number, landUnit: LandUnit): number {
  return landSize * HA_PER_UNIT[landUnit];
}

export function totalFertilizerFromRate(applicationRateKgHa: number, landAreaHa: number) {
  const total_fertilizer_kg = applicationRateKgHa * landAreaHa;
  const total_fertilizer_g = total_fertilizer_kg * 1000;
  return { total_fertilizer_kg, total_fertilizer_g };
}

/** Format area / mass for display without hardcoding prediction values. */
export function formatQuantity(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1000) return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (Math.abs(value) >= 1) return value.toLocaleString(undefined, { maximumFractionDigits: 3 });
  return value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function isValidLandSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
