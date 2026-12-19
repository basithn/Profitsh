import { Directory, File, Paths } from 'expo-file-system';
import { fromChunks, isChunkName, toChunks } from '../lib/persist';
import { State } from '../lib/types';

/** Folder in the app's documents that holds the owner's books (core.json + log-YYYY-MM.json). */
export const DIR = 'profitsh-data';

const dataDir = () => new Directory(Paths.document, DIR);

function readFiles(): Record<string, string> {
  const dir = dataDir();
  if (!dir.exists) return {};
  const out: Record<string, string> = {};
  for (const f of dir.list()) if (f instanceof File && isChunkName(f.name)) out[f.name] = f.textSync();
  return out;
}

/** Write via a temp file and move it into place, so a crash mid-write can't leave a half-written file. */
async function writeFile(name: string, text: string) {
  const dir = dataDir();
  if (!dir.exists) dir.create({ intermediates: true });
  const tmp = new File(dir, `${name}.tmp`);
  await tmp.write(text);
  await tmp.move(new File(dir, name), { overwrite: true });
}

function removeFile(name: string) {
  const f = new File(dataDir(), name);
  if (f.exists) f.delete();
}

export type LoadResult = { kind: 'ok'; state: State } | { kind: 'empty' } | { kind: 'unreadable' };

/**
 * The owner's books on the phone.
 *
 * If saved books exist but can't be read (bad JSON, a missing core file, or broken records),
 * every write is held back so nothing overwrites them. Restoring a backup is the way out:
 * `unblock` moves the unreadable files into profitsh-data-unreadable-<time>/ (kept, not deleted)
 * and lets saving start again.
 */
export class Books {
  blocked = false;
  /** What each file on the phone holds, so a save only rewrites files that changed. */
  private written: Record<string, string> = {};
  /** One write at a time, so two quick saves can't interleave. */
  private queue: Promise<unknown> = Promise.resolve();

  load(): LoadResult {
    try {
      const files = readFiles();
      const state = fromChunks(files);
      if (!state) {
        if (Object.keys(files).length > 0) throw new Error('core file missing');
        return { kind: 'empty' };
      }
      this.written = files;
      return { kind: 'ok', state };
    } catch {
      this.blocked = true;
      return { kind: 'unreadable' };
    }
  }

  /** Save the books. Resolves true once they are on the phone, false if writing is blocked or failed. */
  save(next: State): Promise<boolean> {
    if (this.blocked) return Promise.resolve(false);
    const run = this.queue.then(async () => {
      const chunks = toChunks(next);
      for (const [name, text] of Object.entries(chunks))
        if (this.written[name] !== text) {
          await writeFile(name, text);
          this.written[name] = text;
        }
      for (const name of Object.keys(this.written))
        if (!(name in chunks)) {
          removeFile(name);
          delete this.written[name];
        }
      return true;
    }).catch(() => false);
    this.queue = run;
    return run;
  }

  /**
   * Before a restore while blocked: move the unreadable files aside and allow saving again.
   * Returns false (and stays blocked) if the files could not be moved.
   */
  unblock(now: number): boolean {
    if (!this.blocked) return true;
    try {
      const dir = dataDir();
      if (dir.exists) {
        const files = dir.list().filter((f): f is File => f instanceof File && isChunkName(f.name));
        if (files.length) {
          const aside = new Directory(Paths.document, `${DIR}-unreadable-${now}`);
          if (!aside.exists) aside.create({ intermediates: true });
          for (const f of files) f.moveSync(new File(aside, f.name));
        }
      }
    } catch {
      return false;
    }
    this.written = {};
    this.blocked = false;
    return true;
  }
}
