import React, { useState } from 'react';
import { Text } from 'react-native';
import { fishLabel, SEED_FISH, seedShelfLife } from '../lib/fish';
import { addPurchase, fmtDate, knownVarieties, landedCosts, normName, round2, startOfDay } from '../lib/logic';
import { fmtMoney } from '../lib/money';
import { useStore } from '../state/store';
import { useNow } from '../state/useNow';
import { Btn, C, Card, Chip, ChipRow, DateNav, Field, H, InfoChip, Num, Row, Screen, Seg } from '../components/ui';

type PriceMode = 'perKg' | 'lot';
type Line = { variety: string; qty: string; cost: string; mode: PriceMode; life: string };
const blank = (): Line => ({ variety: '', qty: '', cost: '', mode: 'perKg', life: '' });

/** Harbor price per kg from what the owner typed (per-kg price, or the lot's total price). */
const perKg = (l: Line) => {
  const q = Num(l.qty);
  const c = Num(l.cost);
  return l.mode === 'lot' ? (q > 0 ? round2(c / q) : 0) : c;
};

export default function Buy({ onSaved }: { onSaved: () => void }) {
  const { state, update, t } = useStore();
  const now = useNow();
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const [daysAgo, setDaysAgo] = useState(0);
  const [harbor, setHarbor] = useState('');
  const [extra, setExtra] = useState('');
  const [lines, setLines] = useState<Line[]>([blank()]);
  // Fish this shop has bought before come first, then the common list.
  const mine = knownVarieties(state);
  const choices = [...mine, ...SEED_FISH.map((f) => f.en).filter((n) => !mine.some((m) => m.toLowerCase() === n.toLowerCase()))];

  const set = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pick = (i: number, v: string) =>
    set(i, { variety: v, life: lines[i].life || String(state.settings.defaultShelfLife[v] ?? seedShelfLife(v) ?? '') });

  const valid = lines.filter((l) => l.variety.trim() && Num(l.qty) > 0 && perKg(l) > 0);
  const calc = valid.map((l) => ({ qty: Num(l.qty), rawCostPerKg: perKg(l) }));
  const landed = landedCosts(calc, Num(extra));
  const total = calc.reduce((a, l) => a + l.qty * l.rawCostPerKg, 0) + Num(extra);
  const date = startOfDay(now) - daysAgo * 86400000;

  const save = () => {
    update((s) =>
      addPurchase(s, {
        date: date + 6 * 3600000, // morning of the purchase day
        harbor: harbor.trim(),
        extraCost: Num(extra),
        lines: valid.map((l) => ({
          variety: normName(l.variety),
          qty: Num(l.qty),
          rawCostPerKg: perKg(l),
          shelfLifeDays: Math.max(1, Math.round(Num(l.life) || 2)),
        })),
      }),
    );
    setLines([blank()]); setExtra(''); setHarbor(''); setDaysAgo(0);
    onSaved();
  };

  return (
    <Screen>
      <Card>
        <H>{t('harborPurchase')}</H>
        <DateNav title={daysAgo === 0 ? `${t('today')} · ${fmtDate(date)}` : fmtDate(date)}
          onPrev={() => setDaysAgo((d) => d + 1)} onNext={() => setDaysAgo((d) => Math.max(0, d - 1))} nextDisabled={daysAgo === 0} />
        <Field label={t('harborField')} value={harbor} onChangeText={setHarbor} placeholder="e.g. Kasimedu" />
      </Card>

      {lines.map((l, i) => (
        <Card key={i}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '800', color: C.ink, fontSize: 16 }}>{t('fishN', { n: i + 1 })}</Text>
            {lines.length > 1 && <Btn kind="ghost" title={t('remove')} onPress={() => setLines((ls) => ls.filter((_, j) => j !== i))} style={{ paddingVertical: 4, minHeight: 40 }} />}
          </Row>
          <ChipRow style={{ marginVertical: 10 }}>
            {choices.map((v) => <Chip key={v} label={fishLabel(v, lang)} active={normName(l.variety) === v} onPress={() => pick(i, v)} />)}
          </ChipRow>
          <Field label={t('variety')} value={l.variety} onChangeText={(x) => set(i, { variety: x })} placeholder="e.g. Seer" />
          <Seg style={{ marginTop: 12 }} value={l.mode} onChange={(m) => set(i, { mode: m })}
            options={[{ key: 'perKg', label: t('pricePerKgMode') }, { key: 'lot', label: t('lotTotalMode') }]} />
          <Row style={{ marginTop: 10 }}>
            <Field label={t('qtyKg')} value={l.qty} onChangeText={(x) => set(i, { qty: x })} keyboardType="decimal-pad" placeholder="0" />
            <Field label={l.mode === 'lot' ? t('lotTotal', { cur }) : t('costPerKg', { cur })} value={l.cost}
              onChangeText={(x) => set(i, { cost: x })} keyboardType="decimal-pad" placeholder="0" />
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Field label={t('shelfDays')} value={l.life} onChangeText={(x) => set(i, { life: x })} keyboardType="number-pad" placeholder="2" />
          </Row>
          {valid.includes(l) && (
            <ChipRow style={{ marginTop: 12 }}>
              <InfoChip label={t('landedKg')} value={`${cur}${landed[valid.indexOf(l)]}`} tone="brand" />
              <InfoChip label={t('lineTotal')} value={fmtMoney(Num(l.qty) * perKg(l), cur)} />
            </ChipRow>
          )}
        </Card>
      ))}

      <Btn kind="ghost" title={t('addFish')} onPress={() => setLines((ls) => [...ls, blank()])} style={{ marginBottom: 12 }} />

      <Card>
        <Field label={t('tripCosts', { cur })} value={extra} onChangeText={setExtra} keyboardType="decimal-pad" placeholder="0" />
        <Text style={{ color: C.sub, marginTop: 6, fontSize: 13 }}>{t('tripCostsHelp')}</Text>
        <ChipRow style={{ marginTop: 12 }}>
          <InfoChip label={t('totalSpend')} value={fmtMoney(total, cur)} tone="brand" />
        </ChipRow>
      </Card>

      <Btn title={t('saveToStock')} disabled={valid.length === 0} onPress={save} />
    </Screen>
  );
}
