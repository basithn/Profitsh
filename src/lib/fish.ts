import { Lang } from './types';

/**
 * Common sea fish sold in South Indian markets, with Tamil names.
 * English names are what gets stored; Tamil is shown when the app language is Tamil.
 * Tamil spellings are a first draft: have a native speaker from the pilot market check them.
 */
export const SEED_FISH: { en: string; ta: string; shelf: number }[] = [
  { en: 'Seer', ta: 'வஞ்சிரம்', shelf: 2 },
  { en: 'Red snapper', ta: 'சங்கரா', shelf: 2 },
  { en: 'Trevally', ta: 'பாறை', shelf: 2 },
  { en: 'Pomfret', ta: 'வாவல்', shelf: 2 },
  { en: 'Anchovy', ta: 'நெத்திலி', shelf: 1 },
  { en: 'Sardine', ta: 'மத்தி', shelf: 1 },
  { en: 'Mackerel', ta: 'அயிலை', shelf: 1 },
  { en: 'Squid', ta: 'கணவாய்', shelf: 2 },
  { en: 'Prawn', ta: 'இறால்', shelf: 1 },
  { en: 'Crab', ta: 'நண்டு', shelf: 1 },
  { en: 'Sea bass', ta: 'கொடுவா', shelf: 2 },
  { en: 'Silver whiting', ta: 'கிளங்கான்', shelf: 1 },
  { en: 'Barracuda', ta: 'ஊளி', shelf: 2 },
  { en: 'Indian salmon', ta: 'காலா', shelf: 2 },
];

const TA = new Map(SEED_FISH.map((f) => [f.en.toLowerCase(), f.ta]));

/** Name to show for a stored variety. Unknown (owner-typed) names are shown as typed. */
export function fishLabel(variety: string, lang: Lang): string {
  if (lang !== 'ta') return variety;
  const ta = TA.get(variety.toLowerCase());
  return ta ? `${ta} · ${variety}` : variety;
}

export const seedShelfLife = (variety: string): number | undefined =>
  SEED_FISH.find((f) => f.en.toLowerCase() === variety.toLowerCase())?.shelf;
