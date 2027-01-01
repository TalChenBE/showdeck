/**
 * Renders the video guides: `node render.ts [episode...]`, e.g. `node render.ts 01`. See README.md.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episodes } from './episodes/index.ts';
import { Studio } from './lib/studio.ts';

const voice = process.env.KOKORO_DIR;
if (!voice) throw new Error('Set KOKORO_DIR to the voice model. See README.md.');

const wanted = process.argv.slice(2);
const chosen = episodes.filter((e) => !wanted.length || wanted.some((w) => e.slug.startsWith(w)));
if (chosen.length === 0) throw new Error(`No episode matches ${wanted.join(', ')}`);

for (const episode of chosen) {
  const studio = new Studio(episode, {
    work: process.env.VIDEOS_WORK ?? join(tmpdir(), 'showdeck-videos'),
    out: process.env.VIDEOS_OUT ?? join(import.meta.dirname, '.tmp'),
    voice,
    python: process.env.PYTHON ?? 'python3',
  });
  const result = await studio.produce();
  if (!result) {
    console.log(`${episode.slug}: the script runs`);
    continue;
  }
  const { video, frames, seconds } = result;
  console.log(`${video}: ${seconds.toFixed(0)}s, ${(frames / seconds).toFixed(1)} frames/s`);
}
