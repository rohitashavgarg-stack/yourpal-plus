import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { MessageSquarePlus } from 'lucide-react-native';
import { useRepo } from '@/state/store';
import { NewChatSheet } from '@/components/NewChatSheet';
import { memberById } from '@/state/store';
import { ChipRow, Txt } from '@/ui/primitives';
import { InPageBar, ScreenShell, TopLeftGlow } from '@/ui/Shell';
import { SearchRow, ThreadRow } from '@/components/dashboardCards';

// One row of filters. (The "Unanswered" filter is gone: unread chats sit at the top of the list and carry their unread badge.)
const chips = [
  { key: 'all', label: 'All' },
  { key: 'pt', label: 'PT members' },
  { key: 'floor', label: 'Non-PT members' },
];

export default function Chat() {
  const { threads } = useRepo();
  const [chip, setChip] = useState('all');
  const [q, setQ] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const list = useMemo(() => {
    const l = threads.filter((t) => (chip === 'pt' ? memberById(t.memberId).pt : chip === 'floor' ? !memberById(t.memberId).pt : true));
    const n = q.trim().toLowerCase();
    const f = n ? l.filter((t) => t.name.toLowerCase().includes(n) || t.last.toLowerCase().includes(n)) : l;
    return [...f].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0));
  }, [threads, chip, q]);
  const row = <ChipRow items={chips} active={chip} onPick={setChip} />;
  return (
    <ScreenShell backdrop={<TopLeftGlow />} title="Chat" sticky={row} pinAfter={78}>
      <View style={{ marginTop: 4, gap: 12 }}>
        <SearchRow placeholder="Search chats" filter={false} value={q} onChangeText={setQ} action={{ label: 'Start a conversation', icon: MessageSquarePlus, onPress: () => setNewOpen(true) }} />
        <InPageBar>{row}</InPageBar>
      </View>
      <NewChatSheet visible={newOpen} onClose={() => setNewOpen(false)} />
      <View style={{ marginTop: 16 }}>
        {list.length ? (
          <View>{list.map((t, i) => <ThreadRow key={t.id} t={t} last={i === list.length - 1} />)}</View>
        ) : (
          <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No chats here.</Txt>
        )}
      </View>
    </ScreenShell>
  );
}
