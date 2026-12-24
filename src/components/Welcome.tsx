import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, HostInstance, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../state/store';
import { MARK_BOTTOM, MARK_TOP, WELCOME_GAP, welcomeShift, welcomeWaitMs } from '../lib/welcome';
import { C } from './ui';

// Keep the phone's own splash (logo on teal, set in app.json) up until this screen has drawn the
// same logo in the same place, so the hand-over can't be seen. Called once, at import time, as
// the expo-splash-screen docs ask.
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Same size as `imageWidth` for expo-splash-screen in app.json, so the logo doesn't jump. */
const LOGO = 200;

type Box = { y: number; h: number };
const measure = (v: HostInstance | null) =>
  new Promise<Box | null>((done) => (v ? v.measureInWindow((_x: number, y: number, _w: number, h: number) => done({ y, h })) : done(null)));

/**
 * Welcome screen shown once each time the app is opened: the Profitsh logo, the app name and a
 * greeting in the owner's language. Closes by itself once the books are loaded (at least
 * WELCOME_MIN_MS), or straight away on a tap. Draws over the app, so the app loads underneath it.
 *
 * Position: it opens with the logo in the centre of the whole screen, exactly where the phone's
 * splash had it. When the greeting appears, logo and text move up together so the whole block
 * sits in the middle of the area between the status bar and the navigation bar.
 */
export default function Welcome() {
  const { loaded, t } = useStore();
  const insets = useSafeAreaInsets();
  const [start] = useState(() => Date.now());
  const [skipped, setSkipped] = useState(false);
  const [gone, setGone] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  const [textIn] = useState(() => new Animated.Value(0));
  // Moves the logo and text together. A layout offset (not a transform), so measureInWindow sees it.
  const [shift] = useState(() => new Animated.Value(0));
  const [textH, setTextH] = useState(0);
  const rootRef = useRef<HostInstance>(null);
  const logoRef = useRef<HostInstance>(null);
  const textRef = useRef<HostInstance>(null);

  useEffect(() => {
    if (!loaded || !textH) return;
    const to = welcomeShift(LOGO, textH, insets.top, insets.bottom);
    Animated.parallel([
      Animated.timing(textIn, { toValue: 1, duration: 200, useNativeDriver: false }),
      Animated.timing(shift, { toValue: to, duration: 250, useNativeDriver: false }),
    ]).start(() => {
      // One line in the phone's log with where the block ended up, for the emulator check.
      setTimeout(async () => {
        const [root, logo, text] = await Promise.all([measure(rootRef.current), measure(logoRef.current), measure(textRef.current)]);
        if (!root || !logo || !text) return;
        const top = logo.y + LOGO * MARK_TOP;
        const bottom = text.y + text.h;
        const safeMiddle = root.y + insets.top + (root.h - insets.top - insets.bottom) / 2;
        const off = (top + bottom) / 2 - safeMiddle;
        console.info(
          `Profitsh welcome: centred, block ${Math.round(top)}-${Math.round(bottom)} dp, off safe-area middle by ${off.toFixed(1)} dp ` +
            `(screen ${Math.round(root.h)} dp, bars ${Math.round(insets.top)}/${Math.round(insets.bottom)}, moved ${to.toFixed(1)} dp)`,
        );
      }, 150);
    });
  }, [loaded, textH, insets.top, insets.bottom, textIn, shift]);

  useEffect(() => {
    const wait = welcomeWaitMs(Date.now() - start, loaded, skipped);
    const timer = setTimeout(() => {
      if (welcomeWaitMs(Date.now() - start, loaded, skipped) > 0) return;
      // One line in the phone's log, so the emulator check can confirm the welcome screen showed and closed.
      console.info(`Profitsh welcome: closed after ${Date.now() - start} ms, greeting=${loaded ? t('welcomeHello') : 'none'}, tapped=${skipped}`);
      Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: false }).start(() => setGone(true));
    }, wait);
    return () => clearTimeout(timer);
  }, [loaded, skipped, start, fade, t]);

  const onFirstLayout = async () => {
    // Before anything moves: the logo's centre should be the screen's centre, like the phone's splash.
    const [root, logo] = await Promise.all([measure(rootRef.current), measure(logoRef.current)]);
    const handover = root && logo ? (logo.y + logo.h / 2 - (root.y + root.h / 2)).toFixed(1) : '?';
    console.info(`Profitsh welcome: shown, logo centre off screen centre by ${handover} dp`);
    SplashScreen.hide();
  };

  if (gone) return null;
  return (
    <Animated.View ref={rootRef} style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} onLayout={onFirstLayout}>
      <StatusBar style="light" />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => setSkipped(true)}
        accessibilityRole="button"
        accessibilityLabel={loaded ? `${t('welcomeHello')} ${t('welcomeLine')}` : t('appName')}
      >
        <Animated.View style={[styles.group, { top: shift, bottom: Animated.multiply(shift, -1) }]} pointerEvents="none">
          <View ref={logoRef} collapsable={false}>
            <Image source={require('../../assets/splash-icon.png')} style={{ width: LOGO, height: LOGO }} resizeMode="contain" />
          </View>
          <View
            ref={textRef}
            collapsable={false}
            style={styles.below}
            // Moving the block can change the measured height by a fraction of a pixel (rounding to the
            // screen's pixels); ignore that, or the move would start again and again.
            onLayout={(e) => {
              const h = Math.round(e.nativeEvent.layout.height);
              if (loaded) setTextH((old) => (Math.abs(old - h) < 2 ? old : h));
            }}
          >
            <Text style={styles.name}>{t('appName')}</Text>
            {loaded && (
              <Animated.View style={{ opacity: textIn, alignItems: 'center' }}>
                <Text style={styles.hello}>{t('welcomeHello')}</Text>
                <Text style={styles.line}>{t('welcomeLine')}</Text>
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: C.brandDark, zIndex: 10, elevation: 10 },
  // Full height, logo centred in it; moved up and down as one piece by `shift`.
  group: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  // Text hangs WELCOME_GAP under the fish (not under the logo image's empty canvas), outside the
  // flow so it never pushes the logo off the screen centre.
  below: { position: 'absolute', top: '50%', marginTop: -LOGO / 2 + LOGO * MARK_BOTTOM + WELCOME_GAP, left: 24, right: 24, alignItems: 'center' },
  name: { color: '#fff', fontSize: 30, fontWeight: '800', lineHeight: 36 },
  hello: { color: '#F5B335', fontSize: 22, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  line: { color: '#CFE6EE', fontSize: 17, fontWeight: '600', marginTop: 6, textAlign: 'center' },
});
