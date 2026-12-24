import { StatusBar } from 'expo-status-bar';
import React, { Component, ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Accounts from './src/screens/Accounts';
import Buy from './src/screens/Buy';
import Sell from './src/screens/Sell';
import Stock from './src/screens/Stock';
import { StoreProvider, useStore } from './src/state/store';
import { Banner, Btn, C } from './src/components/ui';
import { useRestore } from './src/state/useRestore';
import Welcome from './src/components/Welcome';
import Gate, { useGate } from './src/components/Gate';
import { TKey } from './src/lib/i18n';

/**
 * Catches a crash while drawing a screen (for example from damaged books) and shows a way out,
 * instead of closing the app on every launch.
 */
class ScreenGuard extends Component<{ children: ReactNode; fallback: (retry: () => void) => ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  retry = () => this.setState({ failed: false });
  render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}

function ScreenError({ retry }: { retry: () => void }) {
  const { t, demo } = useStore();
  const restore = useRestore(retry);
  return (
    <View style={{ padding: 16 }}>
      <Banner tone="bad" text={t('screenError')} />
      <Btn title={t('screenRetry')} onPress={retry} style={{ marginTop: 12 }} />
      {!demo && <Btn kind="ghost" title={t('restore')} onPress={restore} style={{ marginTop: 10 }} />}
    </View>
  );
}

const TABS: { key: Tab; label: TKey; icon: string }[] = [
  { key: 'sell', label: 'tabSell', icon: '🐟' },
  { key: 'stock', label: 'tabStock', icon: '🧊' },
  { key: 'buy', label: 'tabBuy', icon: '⚓' },
  { key: 'accounts', label: 'tabAccounts', icon: '📈' },
];
type Tab = 'sell' | 'stock' | 'buy' | 'accounts';

function Shell() {
  const { loaded, saveError, loadError, t, demo, endDemo } = useStore();
  const { noLock, openLockSettings } = useGate();
  // Open on Sell: at a busy counter the first thing needed is recording a sale.
  const [tab, setTab] = useState<Tab>('sell');
  // The app draws edge to edge (behind the status bar and the system navigation bar), so keep the
  // header below the status bar / camera cut-out and the tab bar above the navigation buttons.
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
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
      {noLock && (
        <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
          <Banner tone="warn" text={t('noLockBanner')} action={t('noLockSet')} onAction={openLockSettings} />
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
            {/* Keyed by tab, so moving to another tab also clears an error. */}
            <ScreenGuard key={tab} fallback={(retry) => <ScreenError retry={retry} />}>
              {tab === 'sell' && <Sell />}
              {tab === 'stock' && <Stock />}
              {tab === 'buy' && <Buy onSaved={() => setTab('stock')} />}
              {tab === 'accounts' && <Accounts />}
            </ScreenGuard>
          </View>
        )}
      </KeyboardAvoidingView>
      <View style={[styles.bar, { paddingBottom: insets.bottom + 6 }]}>
        {TABS.map((x) => (
          <Pressable key={x.key} style={styles.tab} onPress={() => setTab(x.key)}>
            <Text style={{ fontSize: 22 }}>{x.icon}</Text>
            <Text numberOfLines={1} style={[styles.tabTxt, tab === x.key && { color: C.brand, fontWeight: '800' }]}>{t(x.label)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <View style={{ flex: 1 }}>
          <Gate>
            <Shell />
          </Gate>
          <Welcome />
        </View>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { backgroundColor: C.brandDark, paddingHorizontal: 16, paddingBottom: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#A9D3E0', fontSize: 12 },
  bar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, minHeight: 56 },
  tabTxt: { fontSize: 12, color: C.sub, marginTop: 2 },
  demo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E3F1F5', paddingHorizontal: 12, paddingVertical: 8 },
  demoTxt: { flex: 1, color: '#0B4F63', fontWeight: '800', fontSize: 16 },
  demoBtn: { backgroundColor: '#0B4F63', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8 },
  demoBtnTxt: { color: '#fff', fontWeight: '800' },
});
