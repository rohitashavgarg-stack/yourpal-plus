import { useSyncExternalStore } from 'react';
import { COUNTRIES, INDIA } from '@/mock/countries';

// The trainer's own details, as the Edit profile page keeps them. Sample data: the real ones come from the gym.
// The username and the email are set by the gym and cannot be changed here.
export type TrainerProfile = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneIso: string; // which country the phone number is from, so the code is shown
  phone: string; // digits only
  gender: string;
  dob: string; // DD/MM/YYYY
  speciality: string;
  experience: string; // years
  languages: string[];
  bio: string;
  qualification: string;
  registration: string;
  address: string;
  country: string;
  state: string;
  city: string;
  pin: string;
  photo?: string;
};

export const SPECIALITIES = ['Strength and conditioning', 'Weight loss', 'Muscle gain', 'Yoga', 'Functional training', 'Sports performance', 'Rehabilitation', 'Nutrition and diet'];
export const LANGUAGES = ['Hindi', 'English'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const BIO_MAX = 250;

// States for the countries we have a list for. A country without a list gets a plain text box.
export const STATES: Record<string, string[]> = {
  India: ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'],
  'United Arab Emirates': ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain'],
  'United Kingdom': ['England', 'Northern Ireland', 'Scotland', 'Wales'],
};

let state: TrainerProfile = {
  username: 'vikram.rathore',
  email: 'vikram@sarvika.fit',
  firstName: 'Vikram',
  lastName: 'Rathore',
  phoneIso: INDIA.iso,
  phone: '9876543210',
  gender: 'Male',
  dob: '',
  speciality: '',
  experience: '',
  languages: [],
  bio: '',
  qualification: '',
  registration: '',
  address: '',
  country: '',
  state: '',
  city: '',
  pin: '',
  photo: undefined,
};
const subs = new Set<() => void>();

export const getTrainer = () => state;
export function saveTrainer(next: TrainerProfile) {
  state = next;
  subs.forEach((f) => f());
}
export function useTrainer(): TrainerProfile {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getTrainer, getTrainer);
}

export const fullName = (t: TrainerProfile) => (t.firstName + ' ' + t.lastName).trim();
export const initialsOf = (t: TrainerProfile) => ((t.firstName[0] ?? '') + (t.lastName[0] ?? '')).toUpperCase() || 'YP';
export const phoneLine = (t: TrainerProfile) => {
  const k = COUNTRIES.find((x) => x.iso === t.phoneIso) ?? INDIA;
  return k.code + ' ' + t.phone;
};

// How much of the profile is filled, and the next thing to add. The photo, the name and the phone are asked first.
const STEPS: { done: (t: TrainerProfile) => boolean; next: string }[] = [
  { done: (t) => !!t.photo, next: 'add your profile photo' },
  { done: (t) => !!t.gender, next: 'choose your gender' },
  { done: (t) => !!t.dob, next: 'add your date of birth' },
  { done: (t) => !!t.speciality, next: 'choose your speciality' },
  { done: (t) => !!t.experience, next: 'add your experience' },
  { done: (t) => t.languages.length > 0, next: 'pick your languages' },
  { done: (t) => !!t.bio.trim(), next: 'write a short bio' },
  { done: (t) => !!t.qualification.trim(), next: 'add your highest qualification' },
  { done: (t) => !!t.registration.trim(), next: 'add your registration number' },
  { done: (t) => !!t.address.trim() && !!t.country && !!t.city.trim() && !!t.pin.trim(), next: 'add your address' },
];
export function completeness(t: TrainerProfile): { percent: number; next?: string } {
  // the name, the phone and the two fixed fields are always there, so they count as done
  const base = 4;
  const done = STEPS.filter((s) => s.done(t)).length;
  const percent = Math.round(((base + done) / (base + STEPS.length)) * 100);
  const next = STEPS.find((s) => !s.done(t))?.next;
  return { percent, next };
}
