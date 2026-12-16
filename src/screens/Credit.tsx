import React, { useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import { fmtDate } from '../lib/logic';
import { addCustomer, addPayment, creditHistory, customerBalances, deleteCustomer, deletePayment, fmtMoney, totalOutstanding } from '../lib/money';
import { useStore } from '../state/store';
import { useNow } from '../state/useNow';
import { Btn, C, Card, ChipRow, Empty, Field, H, InfoChip, Num, Pill, Row, Screen, Seg } from '../components/ui';

export default function Credit() {
  const { state, update, t } = useStore();
  const now = useNow();
  const cur = state.settings.currency;
  const list = customerBalances(state);
  const [open, setOpen] = useState<string | null>(null);
  const [amt, setAmt] = useState('');
  const [mode, setMode] = useState<'cash' | 'upi'>('cash');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const receive = (customerId: string) => {
    const r = addPayment(state, { customerId, amount: Num(amt), mode, date: now });
    if (r.error) return Alert.alert(r.error);
    update((s) => addPayment(s, { customerId, amount: Num(amt), mode, date: now }).state);
    setAmt('');
  };

  const remind = (cname: string, balance: number) =>
    Share.share({ message: t('reminderText', { name: cname, amount: fmtMoney(balance, cur) }) });

  const remove = (id: string) => {
    const r = deleteCustomer(state, id);
    if (r.error) return Alert.alert(t('settleFirst'));
    Alert.alert(t('deleteCustomer'), '', [
      { text: t('cancel'), style: 'cancel' },
      { text: t('remove'), style: 'destructive', onPress: () => { update((s) => deleteCustomer(s, id).state); setOpen(null); } },
    ]);
  };

  const add = () => {
    if (!name.trim()) return;
    update((s) => addCustomer(s, name, now, phone).state);
    setName(''); setPhone('');
  };

  return (
    <Screen>
      <Card>
        <H>{t('creditBook')}</H>
        <ChipRow>
          <InfoChip label={t('outstanding')} value={fmtMoney(totalOutstanding(state), cur)} tone="brand" />
        </ChipRow>
      </Card>

      {list.length === 0 && <Empty text={t('noCustomers')} />}

      {list.map((c) => {
        const isOpen = open === c.id;
        return (
          <Card key={c.id}>
            <Pressable onPress={() => { setOpen(isOpen ? null : c.id); setAmt(''); }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{c.name}</Text>
                  {!!c.phone && <Text style={{ color: C.sub }}>{c.phone}</Text>}
                </View>
                {c.balance > 0.009
                  ? <Text style={{ fontSize: 20, fontWeight: '800', color: C.bad }}>{fmtMoney(c.balance, cur)}</Text>
                  : <Pill label={t('settled')} tone="good" />}
              </Row>
            </Pressable>
            {isOpen && (
              <View style={{ marginTop: 12, gap: 10 }}>
                <Row>
                  <Field label={t('received', { cur })} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" placeholder={String(Math.max(0, c.balance))} />
                </Row>
                <Seg value={mode} onChange={setMode} options={[{ key: 'cash', label: t('cash') }, { key: 'upi', label: t('upi') }]} />
                <Btn title={t('receive')} disabled={Num(amt) <= 0} onPress={() => receive(c.id)} />
                {c.balance > 0.009 && <Btn kind="ghost" title={`💬 ${t('remind')}`} onPress={() => remind(c.name, c.balance)} />}
                <Text style={{ color: C.sub, fontWeight: '700', marginTop: 6 }}>{t('history')}</Text>
                {creditHistory(state, c.id).map((h) => (
                  <Row key={h.id} style={{ justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.ink, fontWeight: '600' }}>
                        {fmtDate(h.date)} · {h.kind === 'sale' ? `${t('creditSale')}: ${h.note}` : `${t('paymentIn')} (${t(h.note as 'cash' | 'upi')})`}
                      </Text>
                    </View>
                    <Text style={{ fontWeight: '800', color: h.kind === 'sale' ? C.bad : C.good }}>
                      {h.kind === 'sale' ? '+' : '−'}{fmtMoney(h.amount, cur)}
                    </Text>
                    {h.kind === 'payment' && (
                      <Pressable hitSlop={8} style={{ paddingLeft: 10 }} onPress={() =>
                        Alert.alert(t('undo'), '', [
                          { text: t('cancel'), style: 'cancel' },
                          { text: t('undo'), style: 'destructive', onPress: () => update((s) => deletePayment(s, h.id)) },
                        ])}>
                        <Text style={{ color: C.sub, fontSize: 18 }}>✕</Text>
                      </Pressable>
                    )}
                  </Row>
                ))}
                <Btn kind="danger" title={t('deleteCustomer')} onPress={() => remove(c.id)} style={{ marginTop: 6, minHeight: 44, paddingVertical: 8 }} />
              </View>
            )}
          </Card>
        );
      })}

      <Card>
        <H>{t('addCustomerHere')}</H>
        <Row>
          <Field label={t('newCustomer')} value={name} onChangeText={setName} />
        </Row>
        <Row style={{ marginTop: 10 }}>
          <Field label={t('phoneOptional')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </Row>
        <Btn title={t('addCustomer')} disabled={!name.trim()} onPress={add} style={{ marginTop: 12 }} />
      </Card>
    </Screen>
  );
}
