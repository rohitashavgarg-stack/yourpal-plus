import { useSyncExternalStore } from 'react';

// Photos the trainer adds of a member from the trainer app (the camera or the library). They join the member's progress pictures and are marked as added by the coach.
export type AddedPhoto = { id: string; pose: string; uri: string; at: string };

const data: Record<string, AddedPhoto[]> = {};
const subs = new Set<() => void>();
const EMPTY: AddedPhoto[] = [];

export const addMemberPhoto = (memberId: string, p: { pose: string; uri: string }) => {
  const photo: AddedPhoto = { id: String(Date.now()) + Math.random().toString(36).slice(2, 6), pose: p.pose, uri: p.uri, at: new Date().toISOString() };
  data[memberId] = [photo, ...(data[memberId] ?? EMPTY)]; // newest first, and a new array so React sees the change
  subs.forEach((f) => f());
};

export const useMemberPhotos = (memberId: string): AddedPhoto[] =>
  useSyncExternalStore(
    (f) => { subs.add(f); return () => { subs.delete(f); }; },
    () => data[memberId] ?? EMPTY,
    () => EMPTY,
  );
