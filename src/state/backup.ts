import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { backupFileName, makeBackup, parseBackup } from '../lib/persist';
import { State } from '../lib/types';

/** Write a backup file and open the share sheet (WhatsApp, Drive, Gmail, ...). Returns false if sharing isn't available. */
export async function shareBackup(s: State, now: number): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const f = new File(Paths.cache, backupFileName(now));
  if (f.exists) f.delete();
  f.create();
  await f.write(makeBackup(s, now));
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Profitsh backup' });
  return true;
}

/** Let the owner pick a backup file. Returns null if they cancelled. */
export async function pickBackup(): Promise<ReturnType<typeof parseBackup> | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}
