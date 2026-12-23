import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useStore } from '../state/store';
import { welcomeWaitMs } from '../lib/welcome';
import { C } from './ui';

// Keep the phone's own splash (logo on teal, set in app.json) up until this screen has drawn the
// same logo in the same place, so the hand-over can't be seen. Called once, at import time, as
// the expo-splash-screen docs ask.
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Same size as `imageWidth` for expo-splash-screen in app.json, so the logo doesn't jump. */
const LOGO = 200;

/**
 * Welcome screen shown once each time the app is opened: the Profitsh logo, the app name and a
 * greeting in the owner's language. Closes by itself once the books are loaded (at least
 * WELCOME_MIN_MS), or straight away on a tap. Draws over the app, so the app loads underneath it.
 */
export default function Welcome() {
  const { loaded, t } = useStore();
  const [start] = useState(() => Date.now());
  const [skipped, setSkipped] = useState(false);
  const [gone, setGone] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  const [textIn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (loaded) Animated.timing(textIn, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [loaded, textIn]);

  useEffect(() => {
    const wait = welcomeWaitMs(Date.now() - start, loaded, skipped);
    const timer = setTimeout(() => {
      if (welcomeWaitMs(Date.now() - start, loaded, skipped) > 0) return;
      // One line in the phone's log, so the emulator check can confirm the welcome screen showed and closed.
      console.info(`Profitsh welcome: closed after ${Date.now() - start} ms, greeting=${loaded ? t('welcomeHello') : 'none'}, tapped=${skipped}`);
      Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setGone(true));
    }, wait);
    return () => clearTimeout(timer);
  }, [loaded, skipped, start, fade, t]);

  if (gone) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} onLayout={() => {
      console.info('Profitsh welcome: shown');
      SplashScreen.hide();
    }}>
      <StatusBar style="light" />
      <Pressable
        style={styles.fill}
        onPress={() => setSkipped(true)}
        accessibilityRole="button"
        accessibilityLabel={loaded ? `${t('welcomeHello')} ${t('welcomeLine')}` : t('appName')}
      >
        <Image source={require('../../assets/splash-icon.png')} style={{ width: LOGO, height: LOGO }} resizeMode="contain" />
        <View style={styles.below} pointerEvents="none">
          <Text style={styles.name}>{t('appName')}</Text>
          {loaded && (
            <Animated.View style={{ opacity: textIn, alignItems: 'center' }}>
              <Text style={styles.hello}>{t('welcomeHello')}</Text>
              <Text style={styles.line}>{t('welcomeLine')}</Text>
            </Animated.View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: C.brandDark, zIndex: 10, elevation: 10 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Text sits under the centred logo without moving it off centre.
  below: { position: 'absolute', top: '50%', marginTop: LOGO / 2 - 20, left: 24, right: 24, alignItems: 'center' },
  name: { color: '#fff', fontSize: 30, fontWeight: '800' },
  hello: { color: '#F5B335', fontSize: 22, fontWeight: '800', marginTop: 18, textAlign: 'center' },
  line: { color: '#CFE6EE', fontSize: 17, fontWeight: '600', marginTop: 6, textAlign: 'center' },
});
