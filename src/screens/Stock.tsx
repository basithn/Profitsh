import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { fishLabel } from '../lib/fish';
import { TKey } from '../lib/i18n';
import { addWaste, daysLeft, fmtDate, freshness, round3, stockRows } from '../lib/logic';
import { fmtMoney } from '../lib/money';
import { backupReminder } from '../lib/persist';
import { Batch, WasteReason } from '../lib/types';
import { shareBackup } from '../state/backup';
import { useStore } from '../state/store';
import { useNow } from '../state/useNow';
import { Banner, Btn, C, Card, Chip, ChipRow, Empty, Field, InfoChip, Num, Pill, Row, Screen } from '../components/ui';

const tone = { expired: 'bad', today: 'bad', soon: 'warn', ok: 'good' } as const;
const REASONS: { key: WasteReason; label: TKey }[] = [
  { key: 'spoiled', label: 'reasonSpoiled' },
  { key: 'expired', label: 'reasonExpired' },
  { key: 'unsold', label: 'reasonUnsold' },
  { key: 'free', label: 'reasonFree' },
  { key: 'other', label: 'reasonOther' },
];

export default function Stock() {
  const { state, update, t, demo } = useStore();
  const now = useNow();
  const cur = state.settings.currency;
  const lang = state.settings.language;
  const rows = stockRows(state);
  const totalKg = rows.reduce((a, r) => a + r.qty, 0);
  const totalVal = rows.reduce((a, r) => a + r.value, 0);
  const urgent = rows.flatMap((r) => r.batches).filter((b) => ['expired', 'today', 'soon'].includes(freshness(b, now)));
  const [open, setOpen] = useState<string | null>(null);
  const [woQty, setWoQty] = useState('');
  const [woReason, setWoReason] = useState<WasteReason>('spoiled');

  const fresh = (b: Batch) => {
    const d = daysLeft(b, now);
    if (d < 0) return t('expiredAgo', { n: -d });
    if (d === 0) return t('sellToday');
    if (d === 1) return t('oneDayLeft');
    return t('daysLeft', { n: d });
  };

  const startWriteOff = (b: Batch & { left: number }) => {
    setOpen(open === b.id ? null : b.id);
    setWoQty(String(b.left));
    setWoReason(freshness(b, now) === 'expired' ? 'expired' : 'spoiled');
  };

  const confirmWriteOff = (b: Batch & { left: number }) => {
    const qty = round3(Math.min(Num(woQty), b.left));
    if (qty <= 0) return;
    update((s) => addWaste(s, { batchId: b.id, qty, reason: woReason, date: now }));
    setOpen(null);
  };

  const backup = async () => {
    // The sample shop's books must never leave the phone looking like a real backup.
    if (demo) return;
    const ok = await shareBackup(state, now).catch(() => false);
    if (ok) update((s) => ({ ...s, settings: { ...s.settings, lastBackupAt: now } }));
    else Alert.alert(t('shareUnavailable'));
  };

  return (
    <Screen>
      {backupReminder(state, now, demo) && <Banner tone="warn" text={t('backupDue')} action={t('backupNow')} onAction={backup} />}

      <ChipRow style={{ marginBottom: 12 }}>
        <InfoChip label={t('inColdRoom')} value={`${totalKg.toFixed(1)} ${t('kg')}`} tone="brand" />
        <InfoChip label={t('stockValue')} value={fmtMoney(totalVal, cur)} />
      </ChipRow>

      {urgent.length > 0 && (
        <Card style={{ backgroundColor: C.warnBg, borderColor: '#F0D08A' }}>
          <Text style={{ fontWeight: '800', color: C.warn, marginBottom: 4, fontSize: 16 }}>{t('sellFirst')}</Text>
          {urgent.map((b) => (
            <Text key={b.id} style={{ color: C.ink, marginTop: 4, fontSize: 15 }}>
              {fishLabel(b.variety, lang)} · {b.left} {t('kg')} · {fresh(b)}
            </Text>
          ))}
        </Card>
      )}

      {rows.length === 0 && <Empty text={t('noStock')} />}

      {rows.map((r) => (
        <Card key={r.variety}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, flex: 1 }}>{fishLabel(r.variety, lang)}</Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.brand }}>{r.qty} {t('kg')}</Text>
          </Row>
          <ChipRow style={{ marginVertical: 8 }}>
            <InfoChip label={t('avgCostKg')} value={`${cur}${r.avgCost}`} />
            <InfoChip label={t('worth')} value={fmtMoney(r.value, cur)} />
          </ChipRow>
          {r.batches.map((b) => {
            const f = freshness(b, now);
            return (
              <View key={b.id} style={{ borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 10 }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.ink, fontWeight: '700', fontSize: 15 }}>
                      {b.left} {t('kg')} <Text style={{ color: C.sub, fontWeight: '400' }}>{t('ofBought', { qty: b.qty, date: fmtDate(b.purchasedAt) })}</Text>
                    </Text>
                    <Text style={{ color: C.sub, fontSize: 13 }}>
                      {t('costUseBy', { cur, cost: b.costPerKg, date: fmtDate(b.expiresAt) })}
                    </Text>
                  </View>
                  <Pill label={fresh(b)} tone={tone[f]} />
                </Row>
                <Btn kind={f === 'expired' || f === 'today' ? 'danger' : 'ghost'} title={open === b.id ? t('cancel') : t('writeOff')}
                  onPress={() => startWriteOff(b)} style={{ marginTop: 8, paddingVertical: 8, minHeight: 44 }} />
                {open === b.id && (
                  <View style={{ marginTop: 10, gap: 10 }}>
                    <Field label={t('qtyKg')} value={woQty} onChangeText={setWoQty} keyboardType="decimal-pad" />
                    <Text style={{ color: C.sub, fontWeight: '600' }}>{t('writeOffWhy')}</Text>
                    <ChipRow>
                      {REASONS.map((x) => <Chip key={x.key} label={t(x.label)} active={woReason === x.key} onPress={() => setWoReason(x.key)} />)}
                    </ChipRow>
                    <Btn kind="danger" title={t('writeOffConfirm', { qty: round3(Math.min(Num(woQty), b.left)) })}
                      disabled={Num(woQty) <= 0} onPress={() => confirmWriteOff(b)} />
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      ))}
    </Screen>
  );
}
