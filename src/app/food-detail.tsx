import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChefHat, ChevronDown, Info, Leaf, MessageCircle, Pencil, Zap } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { foodDetail } from '@/mock/foodDetail';
import { foodLibrary } from '@/mock/foods';
import { KCAL_COLOR, MACRO_COLOR, MacroSplit, targetsFor } from '@/components/DietParts';
import { PageHeader } from '@/ui/Shell';
import { CardEdge, SoftGlow } from '@/ui/Glass';

const markCol = (k: string) => (k === 'non' ? '#E5484D' : k === 'egg' ? '#E5A93D' : '#1FB67A');
const markLabel = (k: string) => (k === 'non' ? 'Non-veg' : k === 'egg' ? 'Egg' : 'Veg');

function Cap({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink, marginTop: 12 }}>{children}</Text>;
}

// One food: what it is, its calories and macros against a day's targets, micronutrients, ingredients and a short recipe.
// Opened from the food library and from a meal in the diet editor.
export default function FoodDetailPage() {
  const { name, kcal, por } = useLocalSearchParams<{ name?: string; kcal?: string; por?: string }>();
  const ins = useSafeAreaInsets();
  const [micro, setMicro] = useState(false);
  const times = Math.max(0.5, parseFloat(por ?? '1') || 1);
  const d = foodDetail(String(name ?? 'Food'), kcal ? parseInt(kcal, 10) : undefined);
  const k = Math.round(d.kcal * times), p = Math.round(d.p * times), cb = Math.round(d.c * times), f = Math.round(d.f * times);
  const t = targetsFor(1800, 'Balanced');
  const tiles = [
    { l: 'Protein', v: p, tgt: t.p, col: MACRO_COLOR.p },
    { l: 'Carbs', v: cb, tgt: t.c, col: MACRO_COLOR.c },
    { l: 'Fat', v: f, tgt: t.f, col: MACRO_COLOR.f },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#3CCB9A" size={460} opacity={0.22} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <View style={{ gap: 12 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
              <ChefHat size={28} color={c.good} />
            </View>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{d.name}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{d.desc}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[{ l: 'Serving', v: (times === 1 ? '' : times + ' x ') + d.serving }, { l: 'Type', v: markLabel(d.mark), mark: d.mark }].map((x) => (
              <View key={x.l} style={{ gap: 2, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
                <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>{x.l}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {x.mark ? <View style={{ width: 13, height: 13, borderRadius: 3, borderWidth: 1.5, borderColor: markCol(x.mark), alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: markCol(x.mark) }} /></View> : null}
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{x.v}</Text>
                </View>
              </View>
            ))}
          </View>
          {d.estimated ? (
            <View style={{ alignSelf: 'flex-start', height: 28, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.warnFill }}>
              <Info size={13} color={c.amber} />
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.amber }}>Estimated, numbers are approximate</Text>
            </View>
          ) : null}
        </View>

        <Cap>Nutrition</Cap>
        <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 18, gap: 16, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,154,77,0.18)', alignItems: 'center', justifyContent: 'center' }}><Zap size={20} color={KCAL_COLOR} /></View>
            <Text style={{ fontFamily: font.outfit600, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: c.ink }}>{k}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, color: c.muted }}>kcal</Text>
            <View style={{ flex: 1 }} />
            <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'right' }}>{Math.round((k / 1800) * 100) + '% of a\n1,800 kcal day'}</Text>
          </View>
          <MacroSplit p={p} c={cb} f={f} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {tiles.map((m) => (
              <View key={m.l} style={{ flex: 1, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 12, gap: 6 }}>
                <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{m.l}</Text>
                <Text style={{ fontFamily: font.outfit600, fontSize: 22, lineHeight: 28, color: c.ink }}>{m.v}<Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}> g</Text></Text>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: c.surface3, overflow: 'hidden' }}>
                  <View style={{ width: Math.min(100, Math.round((m.v / m.tgt) * 100)) + '%', height: 4, backgroundColor: m.col }} />
                </View>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: micro }} onPress={() => setMicro((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface2, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 }}>
            <Leaf size={20} color={c.good} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Micronutrients</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Fibre, vitamins and minerals</Text>
            </View>
            <View style={{ transform: [{ rotate: micro ? '180deg' : '0deg' }] }}><ChevronDown size={18} color={c.muted} /></View>
          </Pressable>
          {micro ? (
            <View style={{ gap: 10, paddingHorizontal: 4 }}>
              {d.micros.map(([l, v, pct]) => (
                <View key={l} style={{ gap: 5 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.ink }}>{l}</Text>
                    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{v + ', ' + pct + '%'}</Text>
                  </View>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: c.surface3, overflow: 'hidden' }}>
                    <View style={{ width: Math.min(100, pct) + '%', height: 4, backgroundColor: c.good }} />
                  </View>
                </View>
              ))}
              <Text style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 16, color: c.muted }}>Percent of the daily value for an adult. A guide, not medical advice.</Text>
            </View>
          ) : null}
          <CardEdge radius={24} />
        </View>

        <Cap>Ingredients</Cap>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
          {d.ing.map(([n, q, kc], i) => (
            <View key={n + i} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: i < d.ing.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{n}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{kc + ' kcal'}</Text>
              </View>
              <View style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.surface2 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{q}</Text>
              </View>
            </View>
          ))}
          <CardEdge radius={24} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Cap>Recipe</Cap>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{d.time}</Text>
        </View>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingVertical: 8, paddingHorizontal: 16, overflow: 'hidden' }}>
          {d.steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 12, color: c.ink }}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.ink }}>{s}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: 12, paddingBottom: 8 }}>
            <MessageCircle size={16} color={c.accent} />
            <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>{'Tip for members: ' + d.tip}</Text>
          </View>
          <CardEdge radius={24} />
        </View>
      </ScrollView>
      <PageHeader title="Food" moreLabel="Edit food" moreIcon={<Pencil size={20} color={c.ink} />} onMore={() => { const f = foodLibrary.find((x) => x.name === name); router.push((f ? '/food-new?id=' + f.id : '/food-new?fill=1&name=' + encodeURIComponent(d.name) + '&kcal=' + d.kcal + '&p=' + d.p + '&c=' + d.c + '&f=' + d.f + '&serving=' + encodeURIComponent(d.serving) + '&mark=' + d.mark) as never); }} />
    </View>
  );
}
