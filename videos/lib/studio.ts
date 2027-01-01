/**
 * The studio: records a real Showdeck project on a 1920x1080 stage (editor or terminal on the left,
 * the docs site on the right) while it narrates and captions each line.
 *
 * Nothing on screen is mocked: commands run, files are written to disk, and the site on the right
 * is the project's own dev server.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium, type Frame, type Locator, type Page } from 'playwright';
import { codeToTokens, type BundledLanguage } from 'shiki';

const here = import.meta.dirname;
const FPS = 30;
/** Silence after a sentence and after a line, in seconds. */
const SENTENCE_GAP = 0.28;
const LINE_GAP = 0.55;

export interface Episode {
  slug: string;
  title: string;
  /** One line for the video's description. */
  summary: string;
  chapters: string[];
  /** The port of the project's dev server. The address bar always shows Showdeck's default, 5173. */
  port: number;
  /** Files the project starts with, on top of its package.json. */
  files: Record<string, string>;
  /** Scaffold, install and start the dev server before recording. */
  ready: boolean;
  script: (s: Studio) => Promise<void>;
}

export interface Dirs {
  work: string;
  out: string;
  /** The Kokoro voice model's folder. */
  voice: string;
  python: string;
}

interface Sentence {
  caption: string;
  file: string;
  seconds: number;
}

type Token = [text: string, color: string];
type Mode = 'split' | 'code' | 'browser' | 'card';

/** How the voice should say names it would otherwise read wrong. */
const SPOKEN: [RegExp, string][] = [
  [/showdeck\.config\.ts/g, 'showdeck config'],
  [/decks\.meta\.ts/g, 'decks meta dot T S'],
  [/(\w+)\.decks\.tsx/g, '$1 dot decks dot T S X'],
  [/Button\.docs\.mdx/g, 'button dot docs dot M D X'],
  [/package\.json/g, 'package jason'],
  [/docs:dev/g, 'docs dev'],
  [/acme-ui/g, 'acme U I'],
  [/\bnpm\b/g, 'N P M'],
  [/\bMDX\b/g, 'M D X'],
  [/\bAPI\b/g, 'A P I'],
  [/\bon \*/g, 'on star'],
  [/Showdeck|showdeck/g, 'show deck'],
  [/`/g, ''],
];

const sentences = (text: string) => text.split(/(?<=[.?!])\s+(?=[A-Z`])/);
/** `REHEARSE=1` runs a script quickly and silently, to find mistakes in it. It makes no video. */
const REHEARSE = Boolean(process.env.REHEARSE);
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, Math.max(0, ms)));
const stamp = (seconds: number, decimal: string) => {
  const ms = Math.round(seconds * 1000);
  const part = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${part(Math.floor(ms / 3_600_000))}:${part(Math.floor(ms / 60_000) % 60)}:${part(Math.floor(ms / 1000) % 60)}${decimal}${part(ms % 1000, 3)}`;
};

async function tokens(code: string, file: string): Promise<Token[]> {
  const lang = (file.split('.').pop() ?? 'ts') as BundledLanguage;
  const result = await codeToTokens(code, { lang, theme: 'github-dark-dimmed' });
  return result.tokens.flatMap((line, i): Token[] => [
    ...(i > 0 ? [['\n', '#fff'] as Token] : []),
    ...line.map((t): Token => [t.content, t.color ?? '#fff']),
  ]);
}

export class Studio {
  readonly episode: Episode;
  readonly project: string;
  private readonly dirs: Dirs;
  private page!: Page;
  private readonly audioDir: string;
  private readonly framesDir: string;
  /** Set while the script runs only to collect its lines. */
  private lines: string[] | undefined;
  private frames: { file: string; at: number }[] = [];
  private spoken: { at: number; sentence: Sentence }[] = [];
  private marks: { at: number; title: string }[] = [];
  /** Starts the recording, once: on the first card, when it is fully drawn. */
  private startCapture: (() => Promise<void>) | undefined;
  private servers: ChildProcess[] = [];
  private openFile = '';
  private fresh = new Set<string>();

  constructor(episode: Episode, dirs: Dirs) {
    this.episode = episode;
    this.dirs = dirs;
    this.project = join(dirs.work, episode.slug, 'acme-ui');
    this.framesDir = join(dirs.work, episode.slug, 'frames');
    this.audioDir = join(dirs.work, 'audio');
  }

  // ---- The script's vocabulary ------------------------------------------------------------------

  /**
   * Says `text` while `action` runs, then waits for both. In `action`, `await cue(n)` waits until
   * the n-th sentence starts (the first one is 0).
   */
  async say(text: string, action?: (cue: (n: number) => Promise<void>) => Promise<unknown>) {
    if (this.lines) {
      this.lines.push(text);
      return;
    }
    const parts = this.sentencesOf(text);
    const start = Date.now();
    const starts: number[] = [];
    let at = 0;
    for (const part of parts) {
      starts.push(at);
      at += part.seconds + SENTENCE_GAP;
    }
    const cue = (n: number) => sleep(start + (starts[n] ?? 0) * 1000 - Date.now());
    const speak = async () => {
      for (const [i, sentence] of parts.entries()) {
        await cue(i);
        this.spoken.push({ at: Date.now(), sentence });
        await this.stage('caption', sentence.caption);
      }
      await sleep(start + at * 1000 - Date.now());
    };
    await Promise.all([speak(), action?.(cue)]);
    await sleep(LINE_GAP * 1000);
  }

  async chapter(title: string) {
    if (this.lines) return;
    const index = this.episode.chapters.indexOf(title);
    if (index < 0) throw new Error(`No chapter "${title}" in ${this.episode.slug}`);
    this.marks.push({ at: Date.now(), title });
    await this.stage('chapter', index);
  }

  /** Shows a full-screen card. Elements with class `step` appear with `step(n)`. */
  async card(html: string) {
    await this.stage('hideCursor');
    await this.ring();
    await this.stage('card', html);
    await this.stage('mode', 'card');
    await this.startCapture?.();
  }

  step(n: number) {
    return this.stage('step', n);
  }

  async mode(mode: Mode, left?: 'editor' | 'terminal') {
    await this.ring();
    await this.stage('mode', mode, left);
    if (left === 'terminal') await this.stage('terminalTitle', 'acme-ui: terminal');
    await sleep(600);
  }

  /** Opens an address in the browser window. `path` is below the project's site, or a full URL. */
  async open(path: string) {
    const url = path.startsWith('http') ? path : `http://localhost:${this.episode.port}${path}`;
    await this.stage('open', url);
    await this.page.waitForFunction(() => window.frames.length > 0);
    await this.site().waitForURL((u) => u.href === url || u.href === `${url}/`);
    await this.site().waitForLoadState('load');
    await this.showAddress();
  }

  /** Runs a command in the project, showing what it prints. Resolves when it ends, or at `until`. */
  async run(command: string, until?: RegExp) {
    await this.stage('command', command, Math.max(600, command.length * 55));
    await sleep(350);
    const child = spawn(command, {
      cwd: this.project,
      shell: true,
      detached: true,
      env: { ...process.env, NO_COLOR: '1', npm_config_update_notifier: 'false' },
    });
    this.servers.push(child);
    await new Promise<void>((done, fail) => {
      let text = '';
      const print = (data: Buffer) => {
        const chunk = data.toString();
        text += chunk;
        void this.stage('output', chunk);
        if (until?.test(text)) done();
      };
      child.stdout.on('data', print);
      child.stderr.on('data', print);
      child.on('exit', (code) => {
        if (code === 0) done();
        else fail(new Error(`${command} ended with ${code}:\n${text}`));
      });
    });
    await sleep(200);
  }

  /** Opens a project file in the editor. */
  async edit(file: string) {
    const path = join(this.project, file);
    const code = existsSync(path) ? readFileSync(path, 'utf8') : '';
    if (code === '') this.fresh.add(file);
    this.openFile = file;
    await this.showTree();
    await this.stage('file', file.split('/').pop(), await tokens(code, file));
  }

  /** Types the change from the open file's content to `code`, then saves the file. */
  async type(code: string, ms?: number) {
    const path = join(this.project, this.openFile);
    const old = existsSync(path) ? readFileSync(path, 'utf8') : '';
    let from = 0;
    while (from < old.length && old[from] === code[from]) from += 1;
    let tail = 0;
    while (
      tail < old.length - from &&
      tail < code.length - from &&
      old[old.length - 1 - tail] === code[code.length - 1 - tail]
    )
      tail += 1;
    // Added lines: start at the line's start, not at a bracket both versions happen to share.
    if (from + tail === old.length)
      while (
        from > 0 &&
        code[from - 1] !== '\n' &&
        code[from - 1] === code[code.length - tail - 1]
      ) {
        from -= 1;
        tail += 1;
      }
    const to = code.length - tail;
    // Keep the last line break in place, so what follows stays on its own line while typing.
    const typed = code[to - 1] === '\n' && to - from > 1 ? to - 1 : to;
    const duration = REHEARSE ? 300 : (ms ?? Math.max(700, (to - from) * 32));
    await this.stage('type', await tokens(code, this.openFile), from, typed, duration);
    await sleep(350);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, code);
    await this.stage('saved');
  }

  /** `type`, as a replacement of one piece of the open file. */
  replace(find: string, by: string, ms?: number) {
    const code = readFileSync(join(this.project, this.openFile), 'utf8');
    if (!code.includes(find)) throw new Error(`"${find}" is not in ${this.openFile}`);
    return this.type(
      code.replace(find, () => by),
      ms,
    );
  }

  /** Highlights the editor's lines from the one with `first` to the one with `last`. */
  async focus(first?: string, last = first) {
    if (first === undefined) return this.stage('focus', 0, 0);
    const lines = readFileSync(join(this.project, this.openFile), 'utf8').split('\n');
    const from = lines.findIndex((l) => l.includes(first));
    const to = lines.findIndex((l, i) => i >= from && l.includes(last ?? first));
    if (from < 0 || to < 0) throw new Error(`No lines "${first}".."${last}" in ${this.openFile}`);
    return this.stage('focus', from + 1, to + 1);
  }

  /** The docs site's frame. */
  site(): Frame {
    const frame = this.page.frames().find((f) => f.parentFrame() === this.page.mainFrame());
    if (!frame) throw new Error('The site is not open');
    return frame;
  }

  /** The frame of a live preview in the site, by a piece of its address. */
  preview(part: string) {
    return this.site().locator(`iframe[src*="${part}"]`).first().contentFrame();
  }

  /** Draws a ring around an element of the site. Without one, removes it. */
  async ring(target?: Locator) {
    await this.stage('ring', target ? await this.box(target) : undefined);
  }

  async point(target: Locator, ms = 750) {
    const box = await this.box(target);
    const x = box.x + Math.min(box.width / 2, 140);
    const y = box.y + box.height / 2;
    await this.stage('move', x, y, ms);
    await this.page.mouse.move(x, y);
  }

  async click(target: Locator) {
    await this.point(target);
    await this.stage('ripple');
    await this.page.mouse.down();
    await this.page.mouse.up();
    await sleep(450);
    await this.showAddress();
  }

  /** Chooses an option of a native select (whose popup a headless browser doesn't draw). */
  async choose(target: Locator, value: string) {
    await this.point(target);
    await this.stage('ripple');
    await target.selectOption(value);
    await sleep(450);
  }

  /** Types into the focused field, one key at a time. */
  async keys(text: string) {
    await this.page.keyboard.type(text, { delay: 85 });
  }

  press(key: string) {
    return this.page.keyboard.press(key);
  }

  /** Scrolls the site smoothly until `target` is `top` pixels below the top. 0 scrolls to the top. */
  async scrollTo(target: Locator | 0, ms = 1100, top = 110) {
    const frame = this.site();
    const handle = target === 0 ? null : await target.elementHandle();
    await frame.evaluate(
      async ([el, duration, offset]) => {
        const from = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const wanted = el ? from + (el as Element).getBoundingClientRect().top - offset : 0;
        const to = Math.max(0, Math.min(max, wanted));
        const start = performance.now();
        await new Promise<void>((done) => {
          const tick = (now: number) => {
            const t = Math.min(1, Math.max(0, (now - start) / duration));
            const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
            window.scrollTo({ top: from + (to - from) * k, behavior: 'instant' });
            if (t < 1) requestAnimationFrame(tick);
            else done();
          };
          requestAnimationFrame(tick);
        });
      },
      [handle, ms, top] as const,
    );
  }

  /** A heading of the site, for `scrollTo` and `ring`. */
  heading(name: string) {
    return this.site().getByRole('heading', { name, exact: true }).first();
  }

  /** A link or menu item of the site, by its exact text. */
  link(text: string) {
    return this.site()
      .locator('a, [role=treeitem]', { hasText: new RegExp(`^\\s*${text}\\s*$`) })
      .first();
  }

  hideCursor() {
    return this.stage('hideCursor');
  }

  wait(ms: number) {
    return this.lines ? Promise.resolve() : sleep(ms);
  }

  // ---- Production -------------------------------------------------------------------------------

  /** Records the episode and writes the video, its captions and its description. */
  async produce() {
    await this.narrate();
    this.setUpProject();
    rmSync(this.framesDir, { recursive: true, force: true });
    mkdirSync(this.framesDir, { recursive: true });
    try {
      if (this.episode.ready) await this.startServer();
      await this.record();
    } finally {
      for (const child of this.servers) {
        try {
          if (child.pid && child.exitCode === null) process.kill(-child.pid);
        } catch {
          // It ended by itself.
        }
      }
    }
    return REHEARSE ? undefined : this.assemble();
  }

  private stage(name: string, ...args: unknown[]): Promise<void> {
    if (this.lines) return Promise.resolve();
    return this.page.evaluate(
      ([method, params]) =>
        (window as unknown as { stage: Record<string, (...a: unknown[]) => Promise<void>> }).stage[
          method
        ]?.(...params),
      [name, args] as const,
    );
  }

  private async box(target: Locator) {
    await target.waitFor({ timeout: 8000 });
    const box = await target.boundingBox();
    if (!box) throw new Error(`Not visible: ${String(target)}`);
    // Playwright adds the offset of the site's iframe, but doesn't know that the stage scales it.
    const site = await this.page.evaluate(() => {
      const el = document.getElementById('site') as HTMLIFrameElement;
      const { x, y, width } = el.getBoundingClientRect();
      return { x, y, scale: width / el.offsetWidth };
    });
    return {
      x: site.x + (box.x - site.x) * site.scale,
      y: site.y + (box.y - site.y) * site.scale,
      width: box.width * site.scale,
      height: box.height * site.scale,
    };
  }

  private async showAddress() {
    const { host, pathname } = new URL(this.site().url());
    const own = host === `localhost:${this.episode.port}`;
    const shown = own ? 'localhost:5173' : 'talchenbe.github.io/showdeck/playground';
    await this.stage('address', `${shown}${pathname}`);
  }

  private async showTree() {
    interface Row {
      name: string;
      depth: number;
      dir: boolean;
      state: string;
    }
    const files = new Set([this.openFile, 'showdeck.config.ts', 'package.json']);
    const src = join(this.project, 'src');
    for (const entry of readdirSync(src, { recursive: true, withFileTypes: true }))
      if (entry.isFile())
        files.add(join(entry.parentPath, entry.name).slice(this.project.length + 1));
    const rows: Row[] = [];
    const walk = (paths: string[][], depth: number, prefix: string) => {
      const names = [...new Set(paths.map((p) => p[0] ?? ''))];
      const isDir = (n: string) => paths.some((p) => p[0] === n && p.length > 1);
      names.sort((a, b) => Number(isDir(b)) - Number(isDir(a)) || a.localeCompare(b));
      for (const name of names) {
        const path = prefix + name;
        const state = `${path === this.openFile ? 'active' : ''} ${this.fresh.has(path) ? 'fresh' : ''}`;
        rows.push({ name, depth, dir: isDir(name), state });
        if (isDir(name))
          walk(
            paths.filter((p) => p[0] === name && p.length > 1).map((p) => p.slice(1)),
            depth + 1,
            `${path}/`,
          );
      }
    };
    walk(
      [...files].map((f) => f.split('/')),
      0,
      '',
    );
    await this.stage('tree', rows);
  }

  private sentencesOf(text: string): Sentence[] {
    return sentences(text).map((caption) => {
      let spoken = caption;
      for (const [from, to] of SPOKEN) spoken = spoken.replace(from, to);
      const id = createHash('sha1').update(spoken).digest('hex').slice(0, 16);
      const file = join(this.audioDir, `${id}.wav`);
      if (this.lines || !existsSync(file)) return { caption: spoken, file, seconds: 0 };
      const wav = readFileSync(file);
      const seconds = (wav.length - 44) / wav.readUInt32LE(28);
      return { caption, file, seconds: REHEARSE ? seconds / 8 : seconds };
    });
  }

  /** Runs the script without a browser to collect its lines, and speaks the new ones. */
  private async narrate() {
    this.lines = [];
    await this.episode.script(this);
    const all = this.lines.flatMap((line) => this.sentencesOf(line));
    this.lines = undefined;
    const missing = all
      .filter((s) => !existsSync(s.file))
      .map((s) => ({ file: s.file, text: s.caption }));
    if (missing.length === 0) return;
    mkdirSync(this.audioDir, { recursive: true });
    const list = join(this.dirs.work, `${this.episode.slug}-lines.json`);
    writeFileSync(list, JSON.stringify(missing));
    execFileSync(this.dirs.python, [join(here, 'narrate.py'), this.dirs.voice, list], {
      stdio: ['ignore', 'inherit', 'ignore'],
    });
  }

  private setUpProject() {
    rmSync(this.project, { recursive: true, force: true });
    cpSync(join(here, '..', 'starter'), this.project, { recursive: true });
    if (this.episode.ready) {
      execFileSync('npm', ['create', '-y', 'showdeck'], { cwd: this.project, stdio: 'ignore' });
      execFileSync('npm', ['install'], { cwd: this.project, stdio: 'ignore' });
    }
    for (const [file, code] of Object.entries(this.episode.files)) {
      mkdirSync(dirname(join(this.project, file)), { recursive: true });
      writeFileSync(join(this.project, file), code);
    }
  }

  private async startServer() {
    const port = String(this.episode.port);
    const child = spawn('npx', ['showdeck', 'dev', '--port', port], {
      cwd: this.project,
      detached: true,
      stdio: 'ignore',
    });
    this.servers.push(child);
    for (let i = 0; i < 60; i += 1) {
      const up = await fetch(`http://localhost:${port}/`).then(
        (r) => r.ok,
        () => false,
      );
      if (up) return;
      await sleep(500);
    }
    throw new Error(`The dev server did not start on port ${port}`);
  }

  private async record() {
    const browser = await chromium.launch();
    try {
      const viewport = { width: 1920, height: 1080 };
      this.page = await browser.newPage({ viewport, colorScheme: 'light' });
      await this.page.goto(`file://${join(here, '..', 'stage', 'index.html')}`);
      await this.page.evaluate(() => document.fonts.ready);
      await this.stage('episode', this.episode.title, this.episode.chapters);
      const cdp = await this.page.context().newCDPSession(this.page);
      cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
        const file = join(this.framesDir, `${String(this.frames.length).padStart(6, '0')}.jpg`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        this.frames.push({ file, at: (metadata.timestamp ?? 0) * 1000 });
        void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
      });
      this.startCapture = async () => {
        this.startCapture = undefined;
        await sleep(700);
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93 });
      };
      try {
        await this.episode.script(this);
      } catch (error) {
        await this.page.screenshot({
          path: join(this.dirs.work, `${this.episode.slug}-failed.png`),
        });
        throw error;
      }
      await sleep(900);
      await cdp.send('Page.stopScreencast');
    } finally {
      await browser.close();
    }
  }

  private assemble() {
    const { slug } = this.episode;
    const work = join(this.dirs.work, slug);
    const first = this.frames[0]?.at;
    if (first === undefined) throw new Error('No frames were recorded');
    mkdirSync(this.dirs.out, { recursive: true });

    // Frames arrive when the picture changes; each one stays until the next.
    const end = Date.now();
    const list = this.frames.map((f, i) => {
      const seconds = Math.max(0.001, ((this.frames[i + 1]?.at ?? end) - f.at) / 1000);
      return `file '${f.file}'\nduration ${seconds.toFixed(4)}`;
    });
    // ffmpeg ignores the last duration unless another file follows.
    list.push(`file '${this.frames.at(-1)?.file ?? ''}'`);
    writeFileSync(join(work, 'frames.txt'), list.join('\n'));

    // The voice, as one 24 kHz track.
    const rate = 24_000;
    const total = Math.ceil(((end - first) / 1000) * rate);
    const track = Buffer.alloc(44 + total * 2);
    for (const { at, sentence } of this.spoken) {
      const wav = readFileSync(sentence.file);
      wav.copy(track, 44 + Math.max(0, Math.round(((at - first) / 1000) * rate)) * 2, 44);
    }
    track.write('RIFF', 0);
    track.writeUInt32LE(36 + total * 2, 4);
    track.write('WAVEfmt ', 8);
    track.writeUInt32LE(16, 16);
    track.writeUInt16LE(1, 20);
    track.writeUInt16LE(1, 22);
    track.writeUInt32LE(rate, 24);
    track.writeUInt32LE(rate * 2, 28);
    track.writeUInt16LE(2, 32);
    track.writeUInt16LE(16, 34);
    track.write('data', 36);
    track.writeUInt32LE(total * 2, 40);
    writeFileSync(join(work, 'voice.wav'), track);

    const video = join(this.dirs.out, `${slug}.mp4`);
    execFileSync('ffmpeg', [
      ...['-v', 'error', '-y'],
      ...['-f', 'concat', '-safe', '0', '-i', join(work, 'frames.txt')],
      ...['-i', join(work, 'voice.wav')],
      ...['-vf', `fps=${FPS},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`],
      ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-tune', 'animation'],
      ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
      ...['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k'],
      ...['-shortest', '-movflags', '+faststart', video],
    ]);

    const since = (at: number) => Math.max(0, (at - first) / 1000);
    const srt = this.spoken.map(({ at, sentence }, i) => {
      const from = since(at);
      const text = sentence.caption.replaceAll('`', '');
      return `${i + 1}\n${stamp(from, ',')} --> ${stamp(from + sentence.seconds + 0.2, ',')}\n${text}\n`;
    });
    writeFileSync(join(this.dirs.out, `${slug}.srt`), srt.join('\n'));
    const chapters = this.marks.map(
      (m, i) => `${i === 0 ? '00:00' : stamp(since(m.at), '.').slice(3, 8)} ${m.title}`,
    );
    writeFileSync(
      join(this.dirs.out, `${slug}.txt`),
      `${this.episode.title} | Showdeck guides\n\n${this.episode.summary}\n\n${chapters.join('\n')}\n\nDocs: https://talchenbe.github.io/showdeck/\n`,
    );
    return { video, frames: this.frames.length, seconds: since(end) };
  }
}
