import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { fishLabel } from '../lib/fish';
import {
  addSale, allocateFifo, allocCost, deleteSale, kgForAmount, lastSellingPrice, marginPct, payModeOf, priceForMargin,
  round2, saleTotal, startOfDay, stockRows,
} from '../lib/logic';
import { addCustomer, customerBalances, fmtMoney } from '../lib/money';
import { PayMode } from '../lib/types';
import { useStore } from '../state/store';
import { useNow } from '../state/useNow';
import { Banner, Btn, C, Card, Chip, ChipRow, Empty, Field, H, InfoChip, Num, Pill, Row, Screen, Seg, toneForMargin } from '../components/ui';

const WEIGHTS: [number, string][] = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [5, '5']];
const CLEANING = [0, 20, 30, 50, 100];

export default function Sell() {
  const { state, update, t } = useStore();
  const now = useNow();
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const showCost = state.settings.showCost;
  const rows = stockRows(state);
  const customers = customerBalances(state);
  const [variety, setVariety] = useState('');
  const [mode, setMode] = useState<'kg' | 'amt'>('kg');
  const [qty, setQty] = useState('');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [cleaning, setCleaning] = useState('');
  const [pay, setPay] = useState<PayMode>('cash');
  const [customerId, setCustomerId] = useState('');
  const [newName, setNewName] = useState('');
  const [msg, setMsg] = useState('');

  const row = rows.find((r) => r.variety === variety);
  const p = Num(price);
  const q = mode === 'kg' ? Num(qty) : kgForAmount(Num(amount), p);
  const clean = Num(cleaning);
  const alloc = row && q > 0 ? allocateFifo(state, variety, q) : [];
  const cost = allocCost(alloc);
  const unitCost = q > 0 && row ? cost / q : row?.avgCost ?? 0;
  const over = row ? q > row.qty + 1e-9 : false;
  const m = marginPct(p, unitCost);
  const target = priceForMargin(unitCost, state.settings.targetMarginPct);
  const total = round2(q * p + clean);
  const needCustomer = pay === 'credit' && !customers.some((c) => c.id === customerId);
  const canSave = !!row && q > 0 && p > 0 && !over && !needCustomer;

  // Price check without showing numbers, so a customer looking at the phone learns nothing.
  const check = p <= 0 ? null : p < unitCost ? 'bad' : m < state.settings.targetMarginPct ? 'warn' : 'good';
  const checkLabel = check === 'bad' ? t('priceLoss') : check === 'warn' ? t('priceLow') : t('priceGood');

  const choose = (v: string) => {
    setVariety(v);
    setMsg('');
    const last = lastSellingPrice(state, v);
    setPrice(last ? String(last) : '');
  };

  const toggleCost = () => update((s) => ({ ...s, settings: { ...s.settings, showCost: !s.settings.showCost } }));

  const addNewCustomer = () => {
    if (!newName.trim()) return;
    let id = '';
    update((s) => {
      const r = addCustomer(s, newName, now);
      id = r.id;
      return r.state;
    });
    setCustomerId(id);
    setNewName('');
  };

  const save = () => {
    const input = { variety, qty: q, pricePerKg: p, date: now, payment: pay, customerId, cleaning: clean };
    const res = addSale(state, input);
    if (res.error) return Alert.alert(res.error);
    update((s) => {
      const r = addSale(s, input);
      return r.error ? s : r.state;
    });
    setMsg(t('savedSale', { fish: fishLabel(variety, lang), qty: q, total: fmtMoney(total, cur) }));
    setQty(''); setAmount(''); setCleaning(''); setPay('cash'); setCustomerId('');
  };

  const nameOf = (id?: string) => customers.find((c) => c.id === id)?.name ?? '';
  const today = state.sales.filter((x) => x.date >= startOfDay(now)).sort((a, b) => b.date - a.date);

  return (
    <Screen>
      {!!msg && <Banner text={`✓ ${msg}`} />}
      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{t('recordSale')}</Text>
          <Pressable onPress={toggleCost} hitSlop={10} style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
            <Text style={{ color: C.brand, fontWeight: '700' }}>{showCost ? `🙈 ${t('hideCost')}` : `👁 ${t('showCost')}`}</Text>
          </Pressable>
        </Row>
        {rows.length === 0 && <Empty text={t('nothingToSell')} />}
        <ChipRow>
          {rows.map((r) => (
            <Chip key={r.variety} label={`${fishLabel(r.variety, lang)} · ${r.qty}${t('kg')}`} active={variety === r.variety} onPress={() => choose(r.variety)} />
          ))}
        </ChipRow>
        {row && (
          <>
            <Seg style={{ marginTop: 14 }} value={mode} onChange={setMode}
              options={[{ key: 'kg', label: t('byWeight') }, { key: 'amt', label: t('byAmount') }]} />
            {mode === 'kg' && (
              <ChipRow style={{ marginTop: 12 }}>
                {WEIGHTS.map(([w, l]) => <Chip key={w} label={`${l} ${t('kg')}`} active={Num(qty) === w} onPress={() => setQty(String(w))} />)}
              </ChipRow>
            )}
            <Row style={{ marginTop: 12 }}>
              {mode === 'kg'
                ? <Field label={t('soldKg')} value={qty} onChangeText={setQty} keyboardType="decimal-pad" placeholder="0" />
                : <Field label={t('amountWorth', { cur })} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0" />}
              <Field label={t('priceKg', { cur })} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0" />
            </Row>
            {mode === 'amt' && q > 0 && <Text style={{ color: C.sub, marginTop: 6, fontSize: 14 }}>= {q} {t('kg')}</Text>}

            {check && (
              <View style={{ marginTop: 12 }}>
                <Pill label={checkLabel} tone={check} />
              </View>
            )}
            {showCost && (
              <>
                <ChipRow style={{ marginTop: 12 }}>
                  <InfoChip label={t('costKg')} value={`${cur}${round2(unitCost)}`} />
                  <InfoChip label={t('breakEven')} value={`${cur}${round2(unitCost)}`} tone="warn" onPress={() => setPrice(String(round2(unitCost)))} />
                  <InfoChip label={t('priceForMargin', { pct: state.settings.targetMarginPct })} value={`${cur}${target}`} tone="brand" onPress={() => setPrice(String(target))} />
                </ChipRow>
                <Text style={{ color: C.sub, fontSize: 12, marginTop: 6 }}>{t('tapChip')}</Text>
                {q > 0 && p > 0 && !over && (
                  <ChipRow style={{ marginTop: 10 }}>
                    <InfoChip label={t('margin')} value={`${m}%`} tone={toneForMargin(m)} />
                    <InfoChip label={t('profit')} value={fmtMoney(q * p - cost, cur)} tone={q * p - cost >= 0 ? 'good' : 'bad'} />
                  </ChipRow>
                )}
              </>
            )}

            <Text style={{ color: C.sub, fontWeight: '600', marginTop: 16, marginBottom: 6, fontSize: 12 }}>{t('cleaning', { cur })}</Text>
            <ChipRow>
              {CLEANING.map((c) => <Chip key={c} label={c === 0 ? '—' : `${cur}${c}`} active={Num(cleaning) === c && (c > 0 || cleaning !== '')} onPress={() => setCleaning(String(c))} />)}
            </ChipRow>
            <Row style={{ marginTop: 8 }}>
              <Field label="" value={cleaning} onChangeText={setCleaning} keyboardType="decimal-pad" placeholder="0" />
            </Row>

            <Text style={{ color: C.sub, fontWeight: '600', marginTop: 16, marginBottom: 6, fontSize: 12 }}>{t('paidBy')}</Text>
            <Seg value={pay} onChange={setPay}
              options={[{ key: 'cash', label: t('cash') }, { key: 'upi', label: t('upi') }, { key: 'credit', label: t('credit') }]} />
            {pay === 'credit' && (
              <View style={{ marginTop: 12 }}>
                <ChipRow>
                  {customers.map((c) => <Chip key={c.id} label={c.name} active={customerId === c.id} onPress={() => setCustomerId(c.id)} />)}
                </ChipRow>
                <Row style={{ marginTop: 10 }}>
                  <Field label={t('newCustomer')} value={newName} onChangeText={setNewName} />
                  <Btn kind="ghost" title={t('addCustomer')} onPress={addNewCustomer} disabled={!newName.trim()} style={{ minWidth: 80 }} />
                </Row>
                {needCustomer && <Text style={{ color: C.warn, marginTop: 6 }}>{t('pickCustomer')}</Text>}
              </View>
            )}

            {over && <Text style={{ color: C.bad, marginTop: 10, fontWeight: '700' }}>{t('onlyInStock', { qty: row.qty })}</Text>}
            {q > 0 && p > 0 && (
              <View style={{ marginTop: 16, alignItems: 'center' }}>
                <Text style={{ color: C.sub, fontWeight: '600' }}>{t('toCollect')}</Text>
                <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink }}>{fmtMoney(total, cur)}</Text>
              </View>
            )}
            <Btn title={t('saveSale')} disabled={!canSave} onPress={save} style={{ marginTop: 12 }} />
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 6 }}>{t('fifoNote')}</Text>
          </>
        )}
      </Card>

      <Card>
        <H>{t('todaysSales')}</H>
        {today.length === 0 && <Empty text={t('noSalesToday')} />}
        {today.map((x) => {
          const pm = payModeOf(x);
          return (
            <Row key={x.id} style={{ justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: C.ink, fontSize: 15 }}>
                  {fishLabel(x.variety, lang)} · {x.qty} {t('kg')} @ {cur}{x.pricePerKg}
                </Text>
                <Text style={{ color: C.sub, fontSize: 13 }}>
                  {fmtMoney(saleTotal(x), cur)}{x.cleaning ? ` (+${cur}${x.cleaning})` : ''} · {t(pm)}{pm === 'credit' ? ` · ${nameOf(x.customerId)}` : ''}
                  {showCost ? ` · ${t('profit')} ${fmtMoney(x.qty * x.pricePerKg - allocCost(x.allocations), cur)}` : ''}
                </Text>
              </View>
              <Btn kind="ghost" title={t('undo')} style={{ paddingVertical: 4, minHeight: 40 }} onPress={() =>
                Alert.alert(t('undoSale'), t('undoSaleBody'), [
                  { text: t('cancel'), style: 'cancel' },
                  { text: t('undo'), style: 'destructive', onPress: () => update((s) => deleteSale(s, x.id)) },
                ])} />
            </Row>
          );
        })}
      </Card>
    </Screen>
  );
}
