import type { CropType, SoilType, FertilizerType, IrrigationType, GrowthStage } from '../types';

/** Fallback options aligned with AgroFertilizerLossF / Model 2 categories. */
export const CROPS: { value: CropType; img: string }[] = [
  { value: 'Rice',      img: '/images/crops/rice.jpg' },
  { value: 'Wheat',     img: '/images/crops/wheat.jpg' },
  { value: 'Corn',      img: '/images/crops/corn.jpg' },
  { value: 'Vegetable', img: '/images/crops/vegetable.jpg' },
  { value: 'Citrus',    img: '/images/crops/citrus.jpg' },
];

export const SOILS: { value: SoilType; img: string }[] = [
  { value: 'Sandy', img: '/images/soil/sandy.jpg' },
  { value: 'Loamy', img: '/images/soil/loamy.jpg' },
  { value: 'Clay',  img: '/images/soil/clay.jpg' },
];

export const GROWTH_STAGES: { value: GrowthStage; emoji: string }[] = [
  { value: 'Initial', emoji: '🌱' },
  { value: 'Mid', emoji: '🌿' },
  { value: 'Late', emoji: '🌾' },
];

export const IRRIGATION_TYPES: { value: IrrigationType; img: string }[] = [
  { value: 'Drip', img: 'https://images.unsplash.com/photo-1620200423727-8127f75d7f53?q=80&w=400&auto=format&fit=crop' },
  { value: 'Flood', img: 'https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?q=80&w=400&auto=format&fit=crop' },
  { value: 'Sprinkler', img: 'https://commons.wikimedia.org/wiki/Special:FilePath/Irrigational_sprinkler.jpg?width=400' },
];

export const FERTILIZERS: { value: FertilizerType; blurb: Record<'en' | 'ta' | 'hi', string> }[] = [
  { value: 'Urea', blurb: { en: 'High-nitrogen granular fertilizer', ta: 'அதிக நைட்ரஜன் கொண்ட உரம்', hi: 'उच्च नाइट्रोजन दानेदार उर्वरक' } },
  { value: 'NK', blurb: { en: 'Nitrogen + Potassium blend', ta: 'நைட்ரஜன் + பொட்டாசியம்', hi: 'नाइट्रोजन + पोटैशियम' } },
  { value: 'NPK', blurb: { en: 'Balanced nitrogen, phosphorus, potassium', ta: 'சமச்சீர் NPK உரம்', hi: 'संतुलित NPK उर्वरक' } },
  { value: 'PK', blurb: { en: 'Phosphorus + Potassium blend', ta: 'பாஸ்பரஸ் + பொட்டாசியம்', hi: 'फॉस्फोरस + पोटैशियम' } },
];

const CROP_IMG: Record<string, string> = Object.fromEntries(CROPS.map((c) => [c.value, c.img]));
const SOIL_IMG: Record<string, string> = Object.fromEntries(SOILS.map((s) => [s.value, s.img]));
const IRR_IMG: Record<string, string> = Object.fromEntries(IRRIGATION_TYPES.map((i) => [i.value, i.img]));
const STAGE_EMOJI: Record<string, string> = Object.fromEntries(GROWTH_STAGES.map((g) => [g.value, g.emoji]));

export function cropsFromMetadata(values: string[]) {
  return values.map((value) => ({
    value,
    img: CROP_IMG[value] || '/images/crops/rice.jpg',
  }));
}

export function soilsFromMetadata(values: string[]) {
  return values.map((value) => ({
    value,
    img: SOIL_IMG[value] || '/images/soil/loamy.jpg',
  }));
}

export function stagesFromMetadata(values: string[]) {
  return values.map((value) => ({
    value,
    emoji: STAGE_EMOJI[value] || '🌱',
  }));
}

export function irrigationFromMetadata(values: string[]) {
  return values.map((value) => ({
    value,
    img: IRR_IMG[value] || IRRIGATION_TYPES[0].img,
  }));
}

export function fertilizersFromMetadata(values: string[]) {
  const blurbs = Object.fromEntries(FERTILIZERS.map((f) => [f.value, f.blurb]));
  return values.map((value) => ({
    value,
    blurb: blurbs[value] || { en: value, ta: value, hi: value },
  }));
}
