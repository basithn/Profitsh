import React, { useMemo, useRef } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import firebasePkg from 'firebase/package.json';
import { FIREBASE_CONFIG } from '../state/firebase';
import { C } from './ui';

/**
 * Firebase only texts a sign-up code after a reCAPTCHA check, and its check needs a web page.
 * This runs Google's own check (Firebase's RecaptchaVerifier, from Google's servers, same SDK
 * version as the app) in a WebView that reports the web address as the project's Firebase auth
 * domain, which Firebase accepts. Usually nothing shows; when Google wants a picture puzzle, it
 * shows here.
 */
export default function Recaptcha({ lang, onToken, onError, waitText }: {
  lang: string;
  onToken: (token: string) => void;
  onError: (code: string) => void;
  waitText: string;
}) {
  const done = useRef(false);
  const html = useMemo(() => page(lang), [lang]);
  if (!FIREBASE_CONFIG) return null;

  /** Report once: the page can send both a token and a late timeout. */
  const finish = (fn: () => void) => {
    if (done.current) return;
    done.current = true;
    fn();
  };
  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { token?: string; error?: string };
      if (m.token) finish(() => onToken(m.token as string));
      else if (m.error) finish(() => onError(m.error as string));
    } catch {
      /* not ours */
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={() => finish(() => onError('user-cancelled'))}>
      <View style={s.back}>
        <View style={s.box}>
          <View style={s.wait}>
            <ActivityIndicator color={C.brand} />
            <Text style={s.waitTxt}>{waitText}</Text>
          </View>
          <WebView
            style={s.web}
            source={{ html, baseUrl: `https://${FIREBASE_CONFIG.authDomain}` }}
            originWhitelist={['*']}
            javaScriptEnabled
            onMessage={onMessage}
            onError={() => finish(() => onError('auth/network-request-failed'))}
          />
        </View>
      </View>
    </Modal>
  );
}

function page(lang: string) {
  const v = firebasePkg.version;
  const cfg = FIREBASE_CONFIG
    ? { apiKey: FIREBASE_CONFIG.apiKey, authDomain: FIREBASE_CONFIG.authDomain, projectId: FIREBASE_CONFIG.projectId, appId: FIREBASE_CONFIG.appId }
    : {};
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;background:transparent}</style></head><body><div id="rc"></div>
<script>
  function send(m){ window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  window.addEventListener('error', function(){ send({ error: 'auth/network-request-failed' }); });
  setTimeout(function(){ send({ error: 'auth/timeout' }); }, 90000);
</script>
<script type="module">
  import { initializeApp } from 'https://www.gstatic.com/firebasejs/${v}/firebase-app.js';
  import { getAuth, RecaptchaVerifier } from 'https://www.gstatic.com/firebasejs/${v}/firebase-auth.js';
  try {
    const auth = getAuth(initializeApp(${JSON.stringify(cfg)}));
    auth.languageCode = ${JSON.stringify(lang)};
    const verifier = new RecaptchaVerifier(auth, 'rc', { size: 'invisible', 'expired-callback': () => send({ error: 'auth/code-expired' }) });
    verifier.verify().then((t) => send({ token: t })).catch((e) => send({ error: (e && (e.code || e.message)) || String(e) }));
  } catch (e) {
    send({ error: (e && (e.code || e.message)) || String(e) });
  }
</script></body></html>`;
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', height: 520 },
  wait: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  waitTxt: { color: C.ink, fontWeight: '700', fontSize: 16 },
  web: { flex: 1, backgroundColor: 'transparent' },
});
