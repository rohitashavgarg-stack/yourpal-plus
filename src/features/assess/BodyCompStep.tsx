import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { FileText, FolderOpen, Trash2, Upload, CheckCircle2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { Heading, NumField } from './parts';

// Body composition analysis, as in the design: upload the scanner's report, see it fetched, then check the numbers it found, grouped as the report groups them.
// The picker takes a photo or screenshot of the report (JPG or PNG). Reading the numbers off the file is a stand-in for now: the values below are sample numbers until the report reader is connected.

type X = Record<string, any>;
type P = { x: X; set: (k: string, v: any) => void; name: string };

const SAMPLE = { tbw: 36.4, protein: 12.1, minerals: 4.2, fatMass: 18.4, whr: 0.92, visc: 8, weight: 72.4, smm: 31.2, fm: 18.4, bmi: 22.9, pbf: 25.4 };
const kb = (n?: number | null) => (n ? Math.max(1, Math.round(n / 1024)) + ' KB' : '50 KB');

function Badge({ t, tone }: { t: string; tone: 'under' | 'normal' | 'over' }) {
  const bg = tone === 'under' ? c.goodFill : tone === 'normal' ? c.accentFill : c.amberFill;
  const fg = tone === 'under' ? c.good : tone === 'normal' ? c.accent : c.amber;
  return <View style={{ borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: bg }}><Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, color: fg }}>{t}</Text></View>;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surface2 }}><Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{title}</Text></View>
      <View style={{ padding: 16, gap: 12 }}>{children}</View>
    </View>
  );
}

function Line({ label, badge, children }: { label: string; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{label}</Text>
        {badge}
      </View>
      <View style={{ width: 132 }}>{children}</View>
    </View>
  );
}

export function BodyCompStep({ x, set, name }: P) {
  const { showToast } = useStore();
  const [fetching, setFetching] = useState(false);
  const file: { name: string; size?: number | null } | undefined = x.bcaFile;
  const vals: Record<string, number | null> = x.bcaVals ?? {};
  const fetched = x.bca === 'done' && !fetching;
  const put = (k: string) => (n: number | null) => set('bcaVals', { ...vals, [k]: n });

  useEffect(() => {
    if (!fetching) return;
    const t = setTimeout(() => { set('bcaVals', SAMPLE); set('bca', 'done'); setFetching(false); showToast('BCA report has been fetched'); }, 1800);
    return () => clearTimeout(t);
  }, [fetching]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      set('bcaFile', { name: name + '’s report', size: a.fileSize ?? null });
      set('bca', 'fetching');
      setFetching(true);
    } catch { showToast('Could not open the files'); }
  };
  const remove = () => { set('bcaFile', undefined); set('bcaVals', undefined); set('bca', undefined); setFetching(false); };

  return (
    <View style={{ gap: 20 }}>
      <Heading title="Body Composition Analysis" sub="Upload the BCA report to generate body composition insights." />
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 230, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: c.accentFill }} />
        <Image source={require('../../../assets/body-front.png')} resizeMode="contain" style={{ width: 150, height: 230 }} />
      </View>

      <View style={{ borderRadius: 24, padding: 16, gap: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accentFill }}>{file ? <FolderOpen size={24} color={c.accent} /> : <FileText size={24} color={c.accent} />}</View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{file ? file.name : 'Upload BCA / BIA file'}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{file ? '1 item, ' + kb(file.size) : 'JPG or PNG, up to 10 MB.'}</Text>
          </View>
        </View>
        {file ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.btn }}>
              <CheckCircle2 size={16} color={c.white} /><Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>Uploaded</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Remove the report" onPress={remove} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={20} color={c.muted} /></Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Upload file" onPress={pick} style={({ pressed }) => ({ height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: c.chipLine, opacity: pressed ? 0.7 : 1 })}>
            <Upload size={18} color={c.ink} /><Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Upload file</Text>
          </Pressable>
        )}
      </View>

      {fetching ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <ActivityIndicator color={c.accent} /><Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Fetching the report…</Text>
        </View>
      ) : null}

      {!file ? (
        <Pressable accessibilityRole="button" accessibilityLabel="No report yet" onPress={() => set('bca', x.bca === 'none' ? undefined : 'none')} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: x.bca === 'none' ? c.accent : c.muted }}>{x.bca === 'none' ? 'No report for now. Tap to undo' : 'No report yet? Skip this'}</Text>
        </Pressable>
      ) : null}

      {fetched ? (
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <FileText size={20} color={c.ink} />
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Your report insights</Text>
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Check these against the printout and fix any number that was read wrong. These are '+ name + '’s numbers.'}</Text>
          <Group title="Body composition analysis">
            <Line label="Total body water"><NumField label="Total body water" unit="L" value={vals.tbw ?? null} onChange={put('tbw')} lo={10} hi={80} decimal /></Line>
            <Line label="Protein"><NumField label="Protein" unit="kg" value={vals.protein ?? null} onChange={put('protein')} lo={2} hi={40} decimal /></Line>
            <Line label="Minerals"><NumField label="Minerals" unit="kg" value={vals.minerals ?? null} onChange={put('minerals')} lo={1} hi={15} decimal /></Line>
            <Line label="Body fat mass"><NumField label="Body fat mass" unit="kg" value={vals.fatMass ?? null} onChange={put('fatMass')} lo={2} hi={100} decimal /></Line>
            <View style={{ height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}><Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Total weight: <Text style={{ fontFamily: font.geist600, color: c.ink }}>{((vals.tbw ?? 0) + (vals.protein ?? 0) + (vals.minerals ?? 0) + (vals.fatMass ?? 0)).toFixed(1)} kg</Text></Text></View>
          </Group>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1, borderRadius: 22, padding: 14, gap: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>Waist to hip ratio</Text>
              <NumField label="Waist to hip ratio" unit="" value={vals.whr ?? null} onChange={put('whr')} lo={0.5} hi={1.5} decimal />
            </View>
            <View style={{ flex: 1, borderRadius: 22, padding: 14, gap: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>Visceral fat level</Text>
              <NumField label="Visceral fat level" unit="" value={vals.visc ?? null} onChange={put('visc')} lo={1} hi={30} />
            </View>
          </View>
          <Group title="Muscle fat analysis">
            <Line label="Weight" badge={<Badge t="Normal" tone="normal" />}><NumField label="Weight" unit="kg" value={vals.weight ?? null} onChange={put('weight')} lo={20} hi={250} decimal /></Line>
            <Line label="SMM" badge={<Badge t="Normal" tone="normal" />}><NumField label="Skeletal muscle mass" unit="kg" value={vals.smm ?? null} onChange={put('smm')} lo={5} hi={80} decimal /></Line>
            <Line label="Body fat mass" badge={<Badge t="Over" tone="over" />}><NumField label="Body fat mass" unit="kg" value={vals.fm ?? null} onChange={put('fm')} lo={2} hi={100} decimal /></Line>
          </Group>
          <Group title="Obesity analysis">
            <Line label="BMI" badge={<Badge t="Normal" tone="normal" />}><NumField label="BMI" unit="kg/m²" value={vals.bmi ?? null} onChange={put('bmi')} lo={10} hi={60} decimal /></Line>
            <Line label="PBF"><NumField label="Percent body fat" unit="%" value={vals.pbf ?? null} onChange={put('pbf')} lo={3} hi={60} decimal /></Line>
          </Group>
        </View>
      ) : null}
    </View>
  );
}
