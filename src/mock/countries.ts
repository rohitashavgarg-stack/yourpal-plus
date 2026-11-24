// Country codes for sign-in. India comes first and is the default.
export type Country = { name: string; iso: string; code: string; min: number; max: number };

export const INDIA: Country = { name: 'India', iso: 'in', code: '+91', min: 10, max: 10 };

export const COUNTRIES: Country[] = [
  INDIA,
  { name: 'United Arab Emirates', iso: 'ae', code: '+971', min: 9, max: 9 },
  { name: 'United States', iso: 'us', code: '+1', min: 10, max: 10 },
  { name: 'Canada', iso: 'ca', code: '+1', min: 10, max: 10 },
  { name: 'United Kingdom', iso: 'gb', code: '+44', min: 10, max: 10 },
  { name: 'Singapore', iso: 'sg', code: '+65', min: 8, max: 8 },
  { name: 'Australia', iso: 'au', code: '+61', min: 9, max: 9 },
  { name: 'Saudi Arabia', iso: 'sa', code: '+966', min: 9, max: 9 },
  { name: 'Qatar', iso: 'qa', code: '+974', min: 8, max: 8 },
  { name: 'Nepal', iso: 'np', code: '+977', min: 10, max: 10 },
  { name: 'Bangladesh', iso: 'bd', code: '+880', min: 10, max: 10 },
  { name: 'Sri Lanka', iso: 'lk', code: '+94', min: 9, max: 9 },
];

export const isValidNumber = (c: Country, digits: string) =>
  c.name === INDIA.name ? /^[6-9]\d{9}$/.test(digits) : digits.length >= c.min && digits.length <= c.max;

export const flagUri = (iso: string) => `https://flagcdn.com/w80/${iso}.png`;
