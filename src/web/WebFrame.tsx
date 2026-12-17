import React, { useEffect, useState } from 'react';
import { Dimensions, Platform, ScrollView, Text, View, type ScaledSize } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Dumbbell, House, LayoutGrid, MessageSquare, SlidersHorizontal, Sparkles, Users, UserRound, LogIn, ClipboardList, Utensils, Layers, Pencil, CalendarCheck } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { ActionChip, Choice, P, PanelCard, ScreenItem, Timeline } from '@/web/ControlParts';
import { PhoneFrameContext } from '@/web/frameContext';

const PHONE_W = 390;
const PHONE_H = 844;

function useWindow() {
  const [d, setD] = useState(Dimensions.get('window'));
  useEffect(() => {
    const s = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => setD(window));
    return () => s.remove();
  }, []);
  return d;
}

// Web preview only: phones show no scrollbars, so they are hidden here (scrolling still works).
function useHideScrollbars() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.createElement('style');
    // overflow hidden still lets the browser scroll a box when something inside it takes focus (a clipped card row moved the whole page sideways), so a clipped box is made unscrollable
    el.textContent = '* { scrollbar-width: none; -ms-overflow-style: none; } *::-webkit-scrollbar { display: none; width: 0; height: 0; } [style*="overflow: hidden"] { overflow: clip !important; }';
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, []);
}

function StatusBarMock() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 47, zIndex: 500, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30, paddingTop: 6 }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: c.ink }}>9:41</Text>
      <View style={{ position: 'absolute', left: 140, top: 11, width: 110, height: 32, borderRadius: 18, backgroundColor: '#000000' }} />
      <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: c.ink }}>5G  100%</Text>
    </View>
  );
}

// The demo controls: what the app shows (gym, empty or busy), how sets are entered, and a list of screens to jump to. Outside the phone on a wide screen.
function SidePanel({ height }: { height: number }) {
  const { role, setRole, programId, setProgram, empty, setEmpty, planKind, setPlanKind, journey, setJourney, memberStage, setMemberStage, memberJourney, setMemberJourney, fitnessView, setFitnessView, navVersion, setNavVersion, healthData, setHealthData, achievements, setAchievements, pinned, setPinnedIds, showToast, signIn } = useStore();
  const [who, setWho] = useState('Trainer');
  useEffect(() => { if (memberJourney !== 'As the member is') setWho('Member'); }, [memberJourney]); // a new member opens with the member journey showing
  const go = (path: string) => router.navigate(path as never);
  const prog = programs.find((p) => p.id === programId)?.gym ?? 'Antimatter';
  return (
    <View style={{ width: 330, height, borderRadius: 28, backgroundColor: P.bg, borderWidth: 1, borderColor: P.line, overflow: 'hidden' }}>
      <View style={{ padding: 16, paddingBottom: 10 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: P.ink }}>Demo controls</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: P.muted }}>Change what the trainer app shows. Nothing here is part of the app.</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10 }}>
        <PanelCard icon={SlidersHorizontal} title="Trainer">
          <Choice label="Gym" options={programs.map((p) => p.gym.split(' ')[0])} value={prog.split(' ')[0]} onPick={(g) => setProgram(programs.find((p) => p.gym.split(' ')[0] === g)!.id)} />
          <Choice label="Role" options={['Trainer', 'Head trainer']} value={role} onPick={(v) => setRole(v as 'Trainer' | 'Head trainer')} />
          <Choice label="Home" options={['Busy day', 'All caught up']} value={empty ? 'All caught up' : 'Busy day'} onPick={(v) => setEmpty(v === 'All caught up')} />
        </PanelCard>
        <PanelCard icon={Layers} title="Version">
          <Choice label="Navigation" options={['Current', 'New']} value={navVersion} onPick={setNavVersion} />
          <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: P.muted }}>{navVersion === 'New' ? 'Search sits beside the bar. Plans opens as its own page with Workout and Diet at the bottom.' : 'Four tabs. Plans splits the bar into Workout and Diet.'}</Text>
        </PanelCard>
        <PanelCard icon={CalendarCheck} title="Journey">
          <Choice label="Whose journey" options={['Trainer', 'Member']} value={who} onPick={setWho} />
          {who === 'Trainer' ? <Timeline label="Where the trainer is" value={journey} onPick={setJourney} steps={[
            { k: 'No members yet', sub: 'Nothing assigned, Home is empty' },
            { k: 'Members assigned', sub: 'Your gym assigns the first members' },
            { k: 'Needs assessment', sub: 'Who to assess first' },
            { k: 'Needs plans', sub: 'Plans, goals and diets to give' },
            { k: 'Running sessions', sub: 'Sessions, check-ins, the first weeks' },
            { k: 'Established', sub: 'Retention, renewals and trends' },
          ]} /> : <Timeline label="Where the member is" value={memberJourney} onPick={(k) => setMemberJourney(k === memberJourney ? 'As the member is' : k)} steps={[
            { k: 'New member', sub: 'Assessment pending' },
            { k: 'Assessed', sub: 'The full page opens, plans any time' },
            { k: 'All done', sub: 'Both plans given' },
          ]} />}
        </PanelCard>
        <PanelCard icon={UserRound} title="Member page">
          <Choice label="Stage" options={['Auto', 'Getting started', 'On track', 'Behind', 'Away', 'Goal reached', 'Paused', 'Expired']} value={memberStage} onPick={setMemberStage} />
          <Choice label="Top card" options={['Current', 'Fitness score']} value={fitnessView} onPick={setFitnessView} />
          <Choice label="Achievements" options={['Shown', 'Hidden']} value={achievements ? 'Shown' : 'Hidden'} onPick={(v) => setAchievements(v === 'Shown')} />
          <Choice label="Health Connect data" options={['Shown', 'Hidden']} value={healthData ? 'Shown' : 'Hidden'} onPick={(v) => setHealthData(v === 'Shown')} />
        </PanelCard>
        <PanelCard icon={Users} title="Members">
          <Choice label="Pinned at the top" options={["Three", "One", "None"]} value={pinned.length === 0 ? "None" : pinned.length === 1 ? "One" : "Three"} onPick={(v) => setPinnedIds(v === "None" ? [] : v === "One" ? ["aarav"] : ["aarav", "diya", "kabir"])} />
        </PanelCard>
        <PanelCard icon={Dumbbell} title="Plans">
          <Choice label="Plan list" options={['Workout plans', 'Diet plans']} value={planKind} onPick={setPlanKind} />
        </PanelCard>
        <PanelCard icon={LayoutGrid} title="Go to a screen">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <ScreenItem icon={House} label="Home" onPress={() => go('/dashboard')} />
            <ScreenItem icon={Users} label="Members" onPress={() => go('/members')} />
            <ScreenItem icon={MessageSquare} label="Chat" onPress={() => go('/chat')} />
            <ScreenItem icon={Layers} label="Plans" onPress={() => go('/plans')} />
            <ScreenItem icon={UserRound} label="Member" onPress={() => go('/member/aarav')} />
            <ScreenItem icon={CalendarCheck} label="Sessions" onPress={() => go('/sessions/aarav')} />
            <ScreenItem icon={Sparkles} label="AI workout" onPress={() => go('/draft?kind=workout')} />
            <ScreenItem icon={Utensils} label="AI diet" onPress={() => go('/draft?kind=diet')} />
            <ScreenItem icon={Pencil} label="By hand" onPress={() => go('/plan/new?kind=workout')} />
            <ScreenItem icon={ClipboardList} label="Plan page" onPress={() => go('/plan/fat4')} />
            <ScreenItem icon={LogIn} label="Sign in" onPress={() => go('/sign-in')} />
          </View>
        </PanelCard>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <ActionChip label="Show a toast" onPress={() => showToast('This is a toast')} />
          <ActionChip label="Signed in" onPress={() => { signIn(); go('/dashboard'); }} />
          <ActionChip label="Reload demo" onPress={() => { if (typeof window !== 'undefined') window.location.reload(); }} />
        </View>
      </ScrollView>
    </View>
  );
}

// On a wide web screen the app sits in an iPhone frame and the demo controls live OUTSIDE the phone. On a phone or a narrow web window the app is full width.
export function WebFrame({ children }: { children: React.ReactNode }) {
  useHideScrollbars();
  const win = useWindow();
  const wide = Platform.OS === 'web' && win.width >= 900;
  if (!wide) return <View style={{ flex: 1 }}>{children}</View>;
  const scale = Math.min(1, (win.height - 48) / (PHONE_H + 24));
  return (
    <View style={{ flex: 1, backgroundColor: '#0A0C10', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 28, paddingTop: 24 }}>
      <View style={{ width: (PHONE_W + 24) * scale, height: (PHONE_H + 24) * scale }}>
        <View style={{ width: PHONE_W + 24, height: PHONE_H + 24, transform: [{ scale }], transformOrigin: 'top left' as never, borderRadius: 56, backgroundColor: '#15181E', borderWidth: 1, borderColor: '#2A2F3A', padding: 12, shadowColor: '#000000', shadowOpacity: 0.5, shadowRadius: 40, shadowOffset: { width: 0, height: 24 } }}>
          <View style={{ width: PHONE_W, height: PHONE_H, borderRadius: 44, overflow: 'hidden', backgroundColor: c.bg }}>
            <PhoneFrameContext.Provider value>
              <SafeAreaInsetsContext.Provider value={{ top: 47, bottom: 30, left: 0, right: 0 }}>
                {children}
                {/* sheets are drawn into this layer, above everything in the app (the tab bar included), like a modal on a phone */}
                <View nativeID="phone-overlay-root" pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 400 }} />
                <StatusBarMock />
              </SafeAreaInsetsContext.Provider>
            </PhoneFrameContext.Provider>
          </View>
        </View>
      </View>
      <SidePanel height={(PHONE_H + 24) * scale} />
    </View>
  );
}
