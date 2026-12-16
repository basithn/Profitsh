import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import Accounts from './src/screens/Accounts';
import Buy from './src/screens/Buy';
import Sell from './src/screens/Sell';
import Stock from './src/screens/Stock';
import { StoreProvider, useStore } from './src/state/store';
import { Banner, C } from './src/components/ui';
import { TKey } from './src/lib/i18n';

const TABS: { key: Tab; label: TKey; icon: string }[] = [
  { key: 'sell', label: 'tabSell', icon: '🐟' },
  { key: 'stock', label: 'tabStock', icon: '🧊' },
  { key: 'buy', label: 'tabBuy', icon: '⚓' },
  { key: 'accounts', label: 'tabAccounts', icon: '📈' },
];
type Tab = 'sell' | 'stock' | 'buy' | 'accounts';

function Shell() {
  const { loaded, saveError, loadError, t, demo, endDemo } = useStore();
  // Open on Sell: at a busy counter the first thing needed is recording a sale.
  const [tab, setTab] = useState<Tab>('sell');
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>{t('appName')}</Text>
        <Text style={styles.sub}>{t('appSub')}</Text>
      </View>
      {demo && (
        <View style={styles.demo}>
          <Text style={styles.demoTxt}>{t('demoBanner')}</Text>
          <Pressable onPress={endDemo} hitSlop={8} style={styles.demoBtn}>
            <Text style={styles.demoBtnTxt}>{t('demoExit')}</Text>
          </Pressable>
        </View>
      )}
      {!demo && (saveError || loadError) && (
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
  demo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFE8A3', paddingHorizontal: 12, paddingVertical: 8 },
  demoTxt: { flex: 1, color: '#5A4300', fontWeight: '700', fontSize: 13 },
  demoBtn: { backgroundColor: '#5A4300', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8 },
  demoBtnTxt: { color: '#fff', fontWeight: '800' },
});
