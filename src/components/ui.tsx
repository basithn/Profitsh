import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

export const C = {
  bg: '#F2F6F8',
  card: '#FFFFFF',
  ink: '#10242F',
  sub: '#5F7480',
  line: '#DCE5EA',
  brand: '#0B6E8A',
  brandDark: '#084F63',
  good: '#1B8A4B',
  warn: '#C77700',
  bad: '#C0392B',
  goodBg: '#E3F4EA',
  warnBg: '#FFF1D6',
  badBg: '#FBE4E1',
  chip: '#E4EEF2',
};

export const SP = { page: 16, gap: 12 };

export const Screen = ({ children }: { children: React.ReactNode }) => (
  <ScrollView contentContainerStyle={{ padding: SP.page, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>
);

export const ChipRow = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>
);

type Tone = 'good' | 'warn' | 'bad' | 'neutral' | 'brand';
const TONES: Record<Tone, [string, string]> = {
  good: [C.goodBg, C.good], warn: [C.warnBg, C.warn], bad: [C.badBg, C.bad], neutral: [C.chip, C.ink], brand: ['#DCEFF5', C.brandDark],
};

/** Labelled value chip: small caption over a bold value. Tappable when onPress is given. */
export const InfoChip = ({ label, value, tone = 'neutral', onPress }: { label: string; value: string; tone?: Tone; onPress?: () => void }) => {
  const [bg, fg] = TONES[tone];
  const body = (
    <>
      <Text style={[s.infoLbl, { color: fg }]}>{label}</Text>
      <Text style={[s.infoVal, { color: fg }]}>{value}</Text>
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [s.info, { backgroundColor: bg, opacity: pressed ? 0.7 : 1 }]}>{body}</Pressable>
  ) : (
    <View style={[s.info, { backgroundColor: bg }]}>{body}</View>
  );
};

export const DateNav = ({ title, subtitle, onPrev, onNext, nextDisabled }: {
  title: string; subtitle?: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean;
}) => (
  <View style={s.nav}>
    <Pressable onPress={onPrev} style={s.navBtn} hitSlop={8}><Text style={s.navArrow}>‹</Text></Pressable>
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={s.navTitle}>{title}</Text>
      {!!subtitle && <Text style={s.navSub}>{subtitle}</Text>}
    </View>
    <Pressable onPress={onNext} disabled={nextDisabled} style={[s.navBtn, nextDisabled && { opacity: 0.35 }]} hitSlop={8}><Text style={s.navArrow}>›</Text></Pressable>
  </View>
);

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const H = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.h}>{children}</Text>
    {!!sub && <Text style={s.hSub}>{sub}</Text>}
  </View>
);

export const Btn = ({
  title, onPress, kind = 'primary', disabled, style,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; style?: ViewStyle;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      s.btn,
      kind === 'ghost' && s.btnGhost,
      kind === 'danger' && s.btnDanger,
      (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
      style,
    ]}
  >
    <Text style={[s.btnTxt, kind === 'ghost' && { color: C.brand }, kind === 'danger' && { color: C.bad }]}>{title}</Text>
  </Pressable>
);

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.brand }]}>
    <Text style={[s.chipTxt, active && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);

export const Pill = ({ label, tone }: { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }) => {
  const map = {
    good: [C.goodBg, C.good], warn: [C.warnBg, C.warn], bad: [C.badBg, C.bad], neutral: [C.chip, C.sub],
  } as const;
  return (
    <View style={[s.pill, { backgroundColor: map[tone][0] }]}>
      <Text style={{ color: map[tone][1], fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
};

export const Field = ({ label, ...p }: TextInputProps & { label: string }) => (
  <View style={{ flex: 1, minWidth: 90 }}>
    <Text style={s.lbl}>{label}</Text>
    <TextInput placeholderTextColor="#9AABB5" style={s.input} {...p} />
  </View>
);

export const Num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }, style]}>{children}</View>
);

export const Stat = ({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) => (
  <View style={s.stat}>
    <Text style={s.lbl}>{label}</Text>
    <Text style={[s.statV, tone === 'good' && { color: C.good }, tone === 'bad' && { color: C.bad }]}>{value}</Text>
  </View>
);

export const Empty = ({ text }: { text: string }) => (
  <Text style={{ color: C.sub, textAlign: 'center', padding: 24 }}>{text}</Text>
);

/** One-of-several choice shown as big side-by-side buttons (payment mode, sell mode, ...). */
export function Seg<T extends string>({ options, value, onChange, style }: {
  options: { key: T; label: string }[]; value: T; onChange: (k: T) => void; style?: ViewStyle;
}) {
  return (
    <View style={[s.seg, style]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[s.segBtn, on && { backgroundColor: C.brand }]}>
            <Text style={[s.segTxt, on && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Coloured message strip (saved confirmation, warnings). */
export const Banner = ({ text, tone = 'good', action, onAction }: {
  text: string; tone?: 'good' | 'warn' | 'bad'; action?: string; onAction?: () => void;
}) => {
  const [bg, fg] = TONES[tone];
  return (
    <View style={[s.banner, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontWeight: '700', flex: 1, fontSize: 15 }}>{text}</Text>
      {!!action && onAction && (
        <Pressable onPress={onAction} hitSlop={8} style={s.bannerBtn}>
          <Text style={{ color: fg, fontWeight: '800' }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
};

export const toneForMargin = (m: number): 'good' | 'warn' | 'bad' => (m >= 20 ? 'good' : m >= 0 ? 'warn' : 'bad');

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: SP.gap, borderWidth: 1, borderColor: C.line },
  h: { fontSize: 18, fontWeight: '800', color: C.ink },
  hSub: { fontSize: 12, color: C.sub, marginTop: 2 },
  btn: { backgroundColor: C.brand, paddingVertical: 15, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', minHeight: 52, justifyContent: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.brand },
  btnDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.bad },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 17 },
  chip: { backgroundColor: C.chip, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 24, minHeight: 48, justifyContent: 'center' },
  chipTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
  pill: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10, alignSelf: 'flex-start' },
  lbl: { fontSize: 12, color: C.sub, marginBottom: 4, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 18, color: C.ink, backgroundColor: '#FAFCFD', minHeight: 50 },
  info: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, minWidth: 96 },
  infoLbl: { fontSize: 11, fontWeight: '600', opacity: 0.85 },
  infoVal: { fontSize: 16, fontWeight: '800', marginTop: 1 },
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: SP.gap, gap: 10 },
  navBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  navArrow: { fontSize: 26, color: C.brand, lineHeight: 30, fontWeight: '700' },
  navTitle: { fontWeight: '800', color: C.ink, fontSize: 15 },
  navSub: { color: C.sub, fontSize: 12, marginTop: 1 },
  stat: { flex: 1, minWidth: 100 },
  seg: { flexDirection: 'row', backgroundColor: C.chip, borderRadius: 12, padding: 4, gap: 4 },
  segBtn: { flex: 1, minHeight: 48, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segTxt: { fontWeight: '800', color: C.ink, fontSize: 16 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12, marginBottom: SP.gap },
  bannerBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.6)' },
  statV: { fontSize: 20, fontWeight: '800', color: C.ink },
});
