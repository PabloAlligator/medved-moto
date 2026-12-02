import { sitePath } from '../paths.js';
export const showroomMedia = { count: 270, panorama: sitePath('/site/images/home/showroom/panorama-topaz.webp') };

// Порог появления каждой подписи по фактическому положению техники в MP4 при 30 FPS.
export const showroomCategories = [
  { id: 'pitbike', frame: 0 },
  { id: 'motocross', frame: 20 },
  { id: 'enduro', frame: 57 },
  { id: 'adventure', frame: 96 },
  { id: 'street', frame: 127 },
  { id: 'sport', frame: 168 },
  { id: 'atv', frame: 211 },
  { id: 'snowmobile', frame: 247 },
];
