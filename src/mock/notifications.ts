import { useMemo, useSyncExternalStore } from 'react';
import { useRepo, useStore } from '@/state/store';
import { members } from '@/mock/data';

// The notifications are what the trainer app already knows about and shows elsewhere (the To do on the dashboard, the chat list, the AI draft).
// This page gathers them in one place: nothing here is a new kind of event. Read or not is kept for the session.
export type NotifKind = 'message' | 'request' | 'due' | 'task' | 'risk' | 'milestone' | 'draft';
export type NotifFilter = 'all' | 'messages' | 'requests' | 'todo' | 'members';
export const FILTER_KINDS: Record<NotifFilter, NotifKind[]> = {
  all: ['message', 'request', 'due', 'task', 'risk', 'milestone', 'draft'],
  messages: ['message'],
  requests: ['request'],
  todo: ['due', 'task', 'draft'],
  members: ['risk', 'milestone'],
};
export type Notif = { id: string; kind: NotifKind; name?: string; title: string; sub: string; time?: string; tag?: string; warn?: boolean; route: string; unread: boolean };

const read = new Set<string>();
const subs = new Set<() => void>();
let version = 0;
const emit = () => { version++; subs.forEach((l) => l()); };
const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
export const markRead = (id: string) => { if (!read.has(id)) { read.add(id); emit(); } };
export const markAllRead = (ids: string[]) => { ids.forEach((i) => read.add(i)); emit(); };
export const markUnread = (id: string) => { if (read.delete(id)) emit(); };

const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? '';

export function useNotifs() {
  const { dash, threads, isEmpty } = useRepo();
  const { draftJob } = useStore();
  const v = useSyncExternalStore(subscribe, () => version, () => version);
  const list = useMemo(() => {
    const out: Omit<Notif, 'unread'>[] = [];
    if (draftJob && draftJob.status === 'ready') out.push({ id: 'draft', kind: 'draft', title: draftJob.name + ' is ready', sub: draftJob.kind === 'diet' ? 'Your AI diet draft' : 'Your AI workout draft', route: draftJob.route });
    threads.forEach((t) => out.push({ id: 'th-' + t.id, kind: 'message', name: t.name, title: t.name, sub: t.last, time: t.time, tag: t.flag, warn: !!t.flag, route: '/thread/' + t.id }));
    dash.requests.forEach((r) => out.push({ id: 'rq-' + r.id, kind: 'request', name: nameOf(r.memberId), title: nameOf(r.memberId) + ' asked to change the ' + r.tag.toLowerCase(), sub: r.quote, time: r.time, tag: r.from + ' to ' + r.to, route: '/member/' + r.memberId }));
    dash.reassessments.forEach((r) => out.push({ id: 'as-' + r.id, kind: 'due', name: nameOf(r.memberId), title: r.kind, sub: nameOf(r.memberId) + '. ' + r.last, tag: r.status, warn: r.tone === 'warn', route: '/member/' + r.memberId }));
    dash.pending.forEach((p) => out.push({ id: 'pd-' + p.id, kind: 'task', name: nameOf(p.memberId), title: p.title, sub: p.sub, route: p.route }));
    dash.atRisk.forEach((r) => out.push({ id: 'rk-' + r.id, kind: 'risk', name: nameOf(r.memberId), title: nameOf(r.memberId) + ': ' + r.reason.toLowerCase(), sub: r.chips.join(', '), warn: true, route: '/member/' + r.memberId }));
    dash.milestones.forEach((m) => out.push({ id: 'ms-' + m.id, kind: 'milestone', name: nameOf(m.memberId), title: nameOf(m.memberId) + ': ' + m.label.toLowerCase(), sub: m.big, route: '/member/' + m.memberId }));
    // a chat that is already answered starts as read, and so does good news (a milestone asks for nothing); everything else waits for the trainer
    const answered = new Set(threads.filter((t) => t.unread === 0).map((t) => 'th-' + t.id));
    return out.filter((n) => !isEmpty || n.kind === 'message').map((n) => ({ ...n, unread: !answered.has(n.id) && n.kind !== 'milestone' && !isEmpty }));
  }, [dash, threads, draftJob, isEmpty]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items: Notif[] = useMemo(() => list.map((n) => ({ ...n, unread: n.unread && !read.has(n.id) })), [list, v]);
  return { items, unread: items.filter((n) => n.unread).length };
}
