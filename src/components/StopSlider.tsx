import React, { useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

// A track with a stop for each level. Drag the round handle along it, or touch the track anywhere to jump there; it settles on the nearest stop.
// The end names sit under the track. The picked level is named by the caller next to the title.
export function StopSlider({ stops, value, onChange, name }: { stops: string[]; value: number; onChange: (i: number) => void; name: string }) {
  const [w, setW] = useState(0);
  const [drag, setDrag] = useState(false);
  const box = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const live = useRef({ w: 0, n: stops.length, value, onChange });
  live.current = { w, n: stops.length, value, onChange };
  const geo = useRef({ left: 0, scale: 1 });
  const pick = (pageX: number) => {
    const { w: lw, n, value: cur, onChange: set } = live.current;
    const { left, scale } = geo.current;
    const span = (lw - 24) * scale;
    if (span <= 0) return;
    const r = Math.min(1, Math.max(0, (pageX - left - 12 * scale) / span));
    const i = Math.round(r * (n - 1));
    if (i !== cur) set(i);
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        setDrag(true);
        const x = e.nativeEvent.pageX;
        box.current?.measureInWindow((bx: number, _by: number, bw: number) => {
          geo.current = { left: bx, scale: live.current.w > 0 ? bw / live.current.w : 1 };
          pick(x);
        });
      },
      onPanResponderMove: (e) => pick(e.nativeEvent.pageX),
      onPanResponderRelease: () => setDrag(false),
      onPanResponderTerminate: () => setDrag(false),
    }),
  ).current;
  const last = stops.length - 1;
  const handleLeft = w > 24 ? 12 + (value / last) * (w - 24) - 16 : 0;
  return (
    <View>
      <View
        ref={box}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={name}
        accessibilityValue={{ text: stops[value] }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(Math.min(last, Math.max(0, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        {...pan.panHandlers}
        style={{ height: 44, justifyContent: 'center', cursor: 'pointer' } as never}
      >
        <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: c.track, marginHorizontal: 12 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: c.btn, width: `${(value / last) * 100}%` }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          {stops.map((s, i) => (
            <View key={s} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i <= value ? c.btn : c.surface2 }} />
          ))}
        </View>
        {w > 0 ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: handleLeft, top: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(76,130,247,0.28)', alignItems: 'center', justifyContent: 'center', transform: [{ scale: drag ? 1.12 : 1 }] }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.white, borderWidth: 5, borderColor: c.btn }} />
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{stops[0]}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{stops[last]}</Text>
      </View>
    </View>
  );
}
