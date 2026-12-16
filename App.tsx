import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Accounts from './src/screens/Accounts';
import Buy from './src/screens/Buy';
import Credit from './src/screens/Credit';
import Sell from './src/screens/Sell';
import Stock from './src/screens/Stock';
import { StoreProvider, useStore } from './src/state/store';
import { Banner, C } from './src/components/ui';
import { TKey } from './src/lib/i18n';

const TABS: { key: Tab; label: TKey; icon: string }[] = [
  { key: 'sell', label: 'tabSell', icon: '🐟' },
  { key: 'stock', label: 'tabStock', icon: '🧊' },
  { key: 'buy', label: 'tabBuy', icon: '⚓' },
  { key: 'credit', label: 'tabCredit', icon: '📒' },
  { key: 'accounts', label: 'tabAccounts', icon: '📈' },
];
type Tab = 'sell' | 'stock' | 'buy' | 'credit' | 'accounts';

function Shell() {
  const { loaded, saveError, loadError, t } = useStore();
  // Open on Sell: at a busy counter the first thing needed is recording a sale.
  const [tab, setTab] = useState<Tab>('sell');
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>{t('appName')}</Text>
        <Text style={styles.sub}>{t('appSub')}</Text>
      </View>
      {(saveError || loadError) && (
        <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
          <Banner tone="bad" text={loadError ? 'Saved books could not be read. Nothing will be changed. Restore from a backup in Accounts.' : t('notSaved')} />
        </View>
      )}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {loaded && (
          <View style={{ flex: 1 }}>
            {tab === 'sell' && <Sell />}
            {tab === 'stock' && <Stock />}
            {tab === 'buy' && <Buy onSaved={() => setTab('stock')} />}
            {tab === 'credit' && <Credit />}
            {tab === 'accounts' && <Accounts />}
          </View>
        )}
      </KeyboardAvoidingView>
      <View style={styles.bar}>
        {TABS.map((x) => (
          <Pressable key={x.key} style={styles.tab} onPress={() => setTab(x.key)}>
            <Text style={{ fontSize: 22 }}>{x.icon}</Text>
            <Text numberOfLines={1} style={[styles.tabTxt, tab === x.key && { color: C.brand, fontWeight: '800' }]}>{t(x.label)}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.brandDark, paddingHorizontal: 16, paddingTop: 34, paddingBottom: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#A9D3E0', fontSize: 12 },
  bar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, minHeight: 56 },
  tabTxt: { fontSize: 12, color: C.sub, marginTop: 2 },
});
