import { useCallback } from 'react';
import { Alert } from 'react-native';
import { pickBackup } from './backup';
import { useStore } from './store';

/**
 * Restore from a backup file: pick it, refuse it if it isn't a backup or is damaged, ask before
 * replacing, then say whether it worked. `onRestored` runs after a successful replace.
 */
export function useRestore(onRestored?: () => void) {
  const { t, replace, demo } = useStore();
  return useCallback(async () => {
    // The sample shop is for looking around; restoring there must not touch the owner's files.
    if (demo) return;
    const res = await pickBackup().catch(() => ({ error: 'bad' as const }));
    if (!res) return;
    if ('error' in res) return Alert.alert(t('damaged' in res && res.damaged ? 'restoreDamaged' : 'restoreBad'));
    Alert.alert(t('restoreTitle'), t('restoreBody', res.summary), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('replace'),
        style: 'destructive',
        onPress: () => {
          const ok = replace(res.state);
          Alert.alert(t(ok ? 'restoreDone' : 'restoreFailed'));
          if (ok) onRestored?.();
        },
      },
    ]);
  }, [t, replace, demo, onRestored]);
}
