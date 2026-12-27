import React, { useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import { fishLabel } from '../lib/fish';
import { LANGS, TKey } from '../lib/i18n';
import { dayRange, DAY, fmtDate, periodReport, weekRange } from '../lib/logic';
import { addExpense, deleteExpense, EXPENSE_CATEGORIES, fmtMoney } from '../lib/money';
import { ExpenseCategory } from '../lib/types';
import { shareBackup } from '../state/backup';
import { useRestore } from '../state/useRestore';
import { cloud, useCloudStatus } from '../state/cloud';
import { canSignUp } from '../state/account';
import { useGate } from '../components/Gate';
import { showPhone } from '../lib/account';
import { useStore } from '../state/store';
import { useNow } from '../state/useNow';
import { Btn, C, Card, Chip, ChipRow, DateNav, Empty, Field, H, InfoChip, Num, Pill, Row, Screen, Seg, toneForMargin } from '../components/ui';

const EXP_LABEL: Record<ExpenseCategory, TKey> = {
  ice: 'expIce', covers: 'expCovers', wages: 'expWages', rent: 'expRent', power: 'expPower', other: 'expOther',
};

export default function Accounts() {
  const { state, update, t, demo, startDemo, endDemo } = useStore();
  const now = useNow();
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const [view, setView] = useState<'day' | 'week'>('day');
  const [off, setOff] = useState(0);
  const [cat, setCat] = useState<ExpenseCategory>('ice');
  const [expAmt, setExpAmt] = useState('');
  const [expNote, setExpNote] = useState('');

  const { start, end } = view === 'day' ? dayRange(now, off) : weekRange(now, off);
  const rep = periodReport(state, start, end);
  const money = (n: number) => fmtMoney(n, cur);
  const label = view === 'day' ? fmtDate(start) : `${fmtDate(start)} – ${fmtDate(end - DAY)}`;
  const sub = view === 'day'
    ? off === 0 ? t('today') : off === -1 ? t('yesterday') : ''
    : off === 0 ? t('thisWeek') : off === -1 ? t('lastWeek') : t('weeksAgo', { n: -off });
  const periodExpenses = (state.expenses ?? []).filter((e) => e.date >= start && e.date < end).sort((a, b) => b.date - a.date);

  const switchView = (v: 'day' | 'week') => { setView(v); setOff(0); };

  const share = () =>
    Share.share({
      message:
        `${label}\n${t('sales')} ${money(rep.revenue)}\n${t('cleaningIncome')} ${money(rep.cleaningIncome)}\n` +
        `${t('fishCostSold')} ${money(rep.cogs)}\n${t('wastageLoss')} ${money(rep.wasteCost)}\n${t('expenses')} ${money(rep.expenses)}\n` +
        `${t('netProfit')} ${money(rep.netProfit)} (${rep.marginPct}%)\n\n` +
        `${t('cash')} ${money(rep.cashSales)} · ${t('upi')} ${money(rep.upiSales)}\n\n` +
        rep.varieties.filter((v) => v.sold > 0).map((v) => `${fishLabel(v.variety, lang)}: ${v.sold} ${t('kg')}, ${v.marginPct}%, ${money(v.profit)}`).join('\n'),
    });

  const saveExpense = () => {
    // Expenses entered while looking at a past day are dated to that day.
    const date = off === 0 ? now : start + 12 * 3600 * 1000;
    const r = addExpense(state, { category: cat, amount: Num(expAmt), note: expNote, date });
    if (r.error) return Alert.alert(r.error);
    update((s) => addExpense(s, { category: cat, amount: Num(expAmt), note: expNote, date }).state);
    setExpAmt(''); setExpNote('');
  };

  const backup = async () => {
    if (demo) return;
    const ok = await shareBackup(state, now).catch(() => false);
    if (ok) update((s) => ({ ...s, settings: { ...s.settings, lastBackupAt: now } }));
    else Alert.alert(t('shareUnavailable'));
  };

  const restore = useRestore();

  return (
    <Screen>
      <Seg style={{ marginBottom: 12 }} value={view} onChange={switchView} options={[{ key: 'day', label: t('day') }, { key: 'week', label: t('week') }]} />
      <DateNav title={label} subtitle={sub} onPrev={() => setOff((o) => o - 1)} onNext={() => setOff((o) => o + 1)} nextDisabled={off >= 0} />

      <Card>
        <Text style={{ color: C.sub, fontSize: 13, fontWeight: '600' }}>{t('netProfit')}</Text>
        <Text style={{ fontSize: 34, fontWeight: '800', color: rep.netProfit >= 0 ? C.good : C.bad }}>{money(rep.netProfit)}</Text>
        <ChipRow style={{ marginTop: 12 }}>
          <InfoChip label={t('netMargin')} value={`${rep.marginPct}%`} tone={toneForMargin(rep.marginPct)} />
          <InfoChip label={t('sales')} value={money(rep.revenue)} tone="brand" />
          {rep.cleaningIncome > 0 && <InfoChip label={t('cleaningIncome')} value={money(rep.cleaningIncome)} tone="brand" />}
          <InfoChip label={t('fishCostSold')} value={money(rep.cogs)} />
          <InfoChip label={t('wastageLoss')} value={money(rep.wasteCost)} tone={rep.wasteCost > 0 ? 'bad' : 'neutral'} />
          <InfoChip label={t('expenses')} value={money(rep.expenses)} tone={rep.expenses > 0 ? 'warn' : 'neutral'} />
        </ChipRow>
        <Text style={{ color: C.sub, marginTop: 12, fontSize: 13 }}>
          {t('soldBought', { sold: rep.soldKg, bought: rep.purchasedKg, value: money(rep.purchasedValue) })}
        </Text>
      </Card>

      <Card>
        <H>{t('moneyIn')}</H>
        <ChipRow>
          <InfoChip label={t('cash')} value={money(rep.cashSales)} tone="good" />
          <InfoChip label={t('upi')} value={money(rep.upiSales)} tone="brand" />
        </ChipRow>
        <View style={{ marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: C.chip }}>
          <Text style={{ color: C.sub, fontWeight: '600' }}>{t('cashInHand', { period: t(view) })}</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: C.ink }}>{money(rep.cashInHand)}</Text>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>{t('cashInHandHelp')}</Text>
        </View>
      </Card>

      <Card>
        <H>{t('expenses')}</H>
        {view === 'day' && (
          <>
            <ChipRow>
              {EXPENSE_CATEGORIES.map((c) => <Chip key={c} label={t(EXP_LABEL[c])} active={cat === c} onPress={() => setCat(c)} />)}
            </ChipRow>
            <Row style={{ marginTop: 10 }}>
              <Field label={t('amount', { cur })} value={expAmt} onChangeText={setExpAmt} keyboardType="decimal-pad" placeholder="0" />
              <Field label={t('note')} value={expNote} onChangeText={setExpNote} />
            </Row>
            <Btn title={t('addExpense')} disabled={Num(expAmt) <= 0} onPress={saveExpense} style={{ marginTop: 10, marginBottom: 6 }} />
          </>
        )}
        {periodExpenses.map((e) => (
          <Row key={e.id} style={{ justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 8 }}>
            <Text style={{ color: C.ink, flex: 1 }}>
              {view === 'week' ? `${fmtDate(e.date)} · ` : ''}{t(EXP_LABEL[e.category])}{e.note ? ` · ${e.note}` : ''}
            </Text>
            <Text style={{ fontWeight: '800', color: C.ink }}>{money(e.amount)}</Text>
            <Pressable hitSlop={8} style={{ paddingLeft: 12 }} onPress={() =>
              Alert.alert(t('remove'), '', [
                { text: t('cancel'), style: 'cancel' },
                { text: t('remove'), style: 'destructive', onPress: () => update((s) => deleteExpense(s, e.id)) },
              ])}>
              <Text style={{ color: C.sub, fontSize: 18 }}>✕</Text>
            </Pressable>
          </Row>
        ))}
      </Card>

      {rep.varieties.length === 0 && <Empty text={t('noActivity')} />}

      {rep.varieties.map((v) => (
        <Card key={v.variety}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink, flex: 1 }}>{fishLabel(v.variety, lang)}</Text>
            <Pill label={v.sold > 0 ? `${t('margin')} ${v.marginPct}%` : t('noSales')} tone={v.sold > 0 ? toneForMargin(v.marginPct) : 'neutral'} />
          </Row>
          <Text style={{ color: C.sub, marginTop: 4 }}>
            {t('avgCostPrice', { cur, cost: v.avgCost, price: v.avgPrice, profit: money(v.profit) })}
            {v.wasteCost > 0 ? t('afterWastage', { waste: money(v.wasteCost) }) : ''}
          </Text>
          <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
            {([['opening', v.opening], ['bought', v.purchased], ['sold', v.sold], ['waste', v.wasted], ['left', v.closing]] as const).map(([k, n]) => (
              <View key={k} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ color: C.sub, fontSize: 11 }}>{t(k)}</Text>
                <Text style={{ fontWeight: '800', color: C.ink }}>{n}</Text>
              </View>
            ))}
          </Row>
        </Card>
      ))}

      <Btn kind="ghost" title={`💬 ${t('share')}`} onPress={share} style={{ marginBottom: 14 }} />

      {!demo && <Card>
        <H sub={t('backupHelp')}>{t('backup')}</H>
        <Text style={{ color: C.sub, marginBottom: 10 }}>
          {t('lastBackup', { date: state.settings.lastBackupAt ? fmtDate(state.settings.lastBackupAt) : t('never') })}
        </Text>
        <Btn title={t('backupNow')} onPress={backup} />
        <Btn kind="ghost" title={t('restore')} onPress={restore} style={{ marginTop: 10 }} />
      </Card>}

      {canSignUp && <AccountCard />}
      {cloud.enabled && <CloudCard />}

      <Card>
        <H>{t('settings')}</H>
        <Text style={{ color: C.sub, fontWeight: '600', marginBottom: 6, fontSize: 12 }}>{t('language')}</Text>
        <Seg value={lang} onChange={(l) => update((s) => ({ ...s, settings: { ...s.settings, language: l } }))}
          options={LANGS.map((l) => ({ key: l.code, label: l.label }))} />
        <Row style={{ marginTop: 12 }}>
          <Field label={t('currency')} value={cur} maxLength={4} onChangeText={(x) => update((s) => ({ ...s, settings: { ...s.settings, currency: x } }))} />
          <Field label={t('targetMargin')} value={String(state.settings.targetMarginPct)} keyboardType="number-pad"
            onChangeText={(x) => update((s) => ({ ...s, settings: { ...s.settings, targetMarginPct: Math.min(90, Num(x)) } }))} />
        </Row>
      </Card>

      <Card>
        <H sub={t('demoHelp')}>{t('demoTitle')}</H>
        {demo
          ? <Btn title={t('demoExit')} onPress={endDemo} />
          : <Btn kind="ghost" title={t('demoStart')} onPress={startDemo} />}
      </Card>
    </Screen>
  );
}

/** Who the phone is signed up as, and whether it opens with the screen lock. */
function AccountCard() {
  const { t } = useStore();
  const { account, noLock, openLockSettings, startSignUp } = useGate();
  return (
    <Card>
      <H>{t('accountCard')}</H>
      <Text style={{ color: C.ink, fontWeight: '700', marginBottom: 6 }}>
        {account ? t('accountPhone', { phone: showPhone(account.phone) }) : t('accountNotSigned')}
      </Text>
      <Text style={{ color: noLock ? C.warn : C.sub, marginBottom: noLock ? 10 : 0 }}>{noLock ? t('accountLockOff') : t('accountLockOn')}</Text>
      {noLock && <Btn kind="ghost" title={t('noLockSet')} onPress={openLockSettings} />}
      {!account && <Btn title={t('accountSignUpNow')} onPress={startSignUp} style={{ marginTop: 10 }} />}
    </Card>
  );
}

/** Shown only in builds that have Firebase config. */
function CloudCard() {
  const { t } = useStore();
  const st = useCloudStatus();
  const time = (ms: number) => {
    const d = new Date(ms);
    return `${fmtDate(ms)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const line =
    st.phase === 'synced' ? t('cloudSynced', { time: st.lastSyncedAt ? time(st.lastSyncedAt) : '' })
    : st.phase === 'sending' ? t('cloudSending')
    : st.phase === 'offline' ? t('cloudOffline')
    : st.phase === 'error' ? t('cloudError', { error: st.error ?? '' })
    : t('cloudConnecting');
  const tone = st.phase === 'synced' ? C.good : st.phase === 'error' ? C.bad : C.sub;
  return (
    <Card>
      <H sub={t('cloudHelp')}>{t('cloud')}</H>
      <Text style={{ color: tone, fontWeight: '700', marginBottom: 6 }}>{line}</Text>
      {st.uid && (
        <Text selectable style={{ color: C.sub, fontSize: 12, marginBottom: 10 }}>{t('cloudShopId', { id: st.uid })}</Text>
      )}
      {st.uid && <Btn kind="ghost" title={t('cloudResend')} onPress={() => cloud.resendAll()} />}
    </Card>
  );
}
