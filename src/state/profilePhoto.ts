import { useSyncExternalStore } from 'react';

// The trainer's own profile photo (null shows their initials). Kept for the session, so the Profile page, the Edit page and the header all show the same picture.
let uri: string | null = null;
const subs = new Set<() => void>();
export const setProfilePhoto = (u: string | null) => { uri = u; subs.forEach((f) => f()); };
export const useProfilePhoto = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => uri, () => uri);
