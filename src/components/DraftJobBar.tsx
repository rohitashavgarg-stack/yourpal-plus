import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Sparkles, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { CardEdge } from '@/ui/Glass';

// A plan the AI is drafting in the background: a bar over any page with how far it has got. When it is done the bar says so and opens the draft.
export function DraftJobBar() {
  const { draftJob, clearDraftJob } = useStore();
  const ins = useSafeAreaInsets();
  const path = usePathname();
  if (!draftJob) return null;
  const ready = draftJob.status === 'ready';
  const pct = Math.round(draftJob.progress * 100);
  // on the four main pages it floats just above the bottom navigation; on any other page it is at the bottom of the screen
  const onTabs = ['/dashboard', '/members', '/chat', '/plans'].includes(path);
  const bottom = onTabs ? Math.max(ins.bottom - 6, 14) + 64 + 12 : Math.max(ins.bottom, 12) + 14;
  const open = () => { const r = draftJob.route; clearDraftJob(); router.push(r as never); };
  const body = (
    <>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: ready ? c.goodFill : 'rgba(76,130,247,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        {ready ? <Check size={17} color={c.good} /> : <Sparkles size={16} color={c.accent} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 14.5, lineHeight: 20, color: c.ink }}>{ready ? 'Your plan is ready' : 'Drafting ' + draftJob.name}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{ready ? 'Tap to open ' + draftJob.name : 'You can keep working. ' + pct + '% done'}</Text>
      </View>
    </>
  );
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', bottom, left: 16, right: 16, zIndex: 80 }}>
      <View style={{ borderRadius: 22, backgroundColor: '#232A36', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingVertical: 12, paddingLeft: 14, paddingRight: ready ? 8 : 14, gap: 10, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {ready ? (
            <Pressable accessibilityRole="button" accessibilityLabel={'Your ' + draftJob.kind + ' plan is ready. Open it'} onPress={open} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {body}
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.accent }}>Open</Text>
            </Pressable>
          ) : (
            <View accessible accessibilityRole="progressbar" accessibilityLabel={'Drafting your ' + draftJob.kind + ' plan'} accessibilityValue={{ min: 0, max: 100, now: pct }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {body}
            </View>
          )}
          {ready ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={clearDraftJob} hitSlop={8} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} color={c.muted} />
            </Pressable>
          ) : null}
        </View>
        {ready ? null : (
          <View style={{ height: 5, borderRadius: 3, backgroundColor: c.track, overflow: 'hidden' }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: c.accent, width: `${pct}%` }} />
          </View>
        )}
        <CardEdge radius={22} />
      </View>
    </View>
  );
}
