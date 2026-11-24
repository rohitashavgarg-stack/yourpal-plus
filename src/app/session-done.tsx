import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

// Marking a session now happens on the Sessions page, with the history. Old links still land there.
export default function SessionDone() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  return <Redirect href={('/sessions/' + (id ?? 'aarav') + '?mark=' + (kind === 'skipped' ? 'skipped' : 'done')) as never} />;
}
