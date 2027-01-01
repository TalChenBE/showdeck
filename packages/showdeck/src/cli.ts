import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { cac } from 'cac';
import { build, createServer, preview, type InlineConfig } from 'vite';
import {
  buildManifest,
  loadShowdeckConfig,
  showdeck,
  writeDecksTsconfig,
} from '@showdeckjs/vite-plugin';
import { IMPACTS, report, runTests, testTargets, type Impact } from './test-command.ts';

/** This package's version: `src/cli.ts` and `dist/cli.js` both sit one folder below it. */
function ownVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}

interface CommonOptions {
  config?: string;
  root?: string;
  base?: string;
}

/**
 * The project folder, by its real path. On Windows a folder can have a short 8.3 name too
 * (`C:\Users\RUNNER~1`); Node resolves modules by the long one, so a root given by the short name
 * would put Showdeck's own files "outside" the project for Vite.
 */
function projectRoot(dir: string | undefined): string {
  return realpathSync.native(resolve(dir ?? process.cwd()));
}

function viteConfig(options: CommonOptions, extra: InlineConfig = {}): InlineConfig {
  const root = projectRoot(options.root);
  return {
    root,
    configFile: false,
    plugins: [
      showdeck({
        root,
        ...(options.config ? { configFile: options.config } : {}),
        ...(options.base ? { base: options.base } : {}),
      }),
    ],
    ...extra,
  };
}

function fail(error: unknown): never {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const cli = cac('showdeck');
cli.option('--config <file>', 'Showdeck config file (default: showdeck.config.ts)');
cli.option('--root <dir>', 'Project root (default: current directory)');
cli.option('--base <path>', 'Deploy base path; overrides the config (e.g. /docs/)');

cli
  .command('dev', 'Start the dev server')
  .option('--port <port>', 'Port', { default: 5173 })
  .option('--host [host]', 'Listen on all addresses or the given host')
  .option('--open', 'Open the browser')
  .option('--strictPort', 'Fail if the port is taken')
  .action(
    async (
      options: CommonOptions & {
        port: number | string;
        host?: string | boolean;
        open?: boolean;
        strictPort?: boolean;
      },
    ) => {
      const server = await createServer(
        viteConfig(options, {
          server: {
            port: Number(options.port),
            ...(options.host !== undefined ? { host: options.host } : {}),
            ...(options.open ? { open: true } : {}),
            ...(options.strictPort ? { strictPort: true } : {}),
          },
        }),
      );
      await server.listen();
      server.printUrls();
      server.bindCLIShortcuts({ print: true });
    },
  );

cli
  .command('build', 'Build the static site')
  .option('--outDir <dir>', 'Output folder', { default: 'dist' })
  .action(async (options: CommonOptions & { outDir: string }) => {
    await build(viteConfig(options, { build: { outDir: options.outDir, emptyOutDir: true } }));
  });

cli
  .command('preview', 'Serve the built site')
  .option('--port <port>', 'Port', { default: 4173 })
  .option('--outDir <dir>', 'Output folder', { default: 'dist' })
  .option('--host [host]', 'Listen on all addresses or the given host')
  .option('--strictPort', 'Fail if the port is taken')
  .action(
    async (
      options: CommonOptions & {
        port: number | string;
        outDir: string;
        host?: string | boolean;
        strictPort?: boolean;
      },
    ) => {
      const server = await preview(
        viteConfig(options, {
          build: { outDir: options.outDir },
          preview: {
            port: Number(options.port),
            ...(options.host !== undefined ? { host: options.host } : {}),
            ...(options.strictPort ? { strictPort: true } : {}),
          },
        }),
      );
      server.printUrls();
    },
  );

cli
  .command('tsconfig', 'Write .showdeck/tsconfig.decks.json, which typechecks every deck')
  .action(async (options: CommonOptions) => {
    const root = projectRoot(options.root);
    const { config } = await loadShowdeckConfig(root, options.config);
    const { files } = await buildManifest(config, { includeDrafts: true });
    const out = writeDecksTsconfig(config.root, files.variants.values());
    console.log(`Wrote ${out}. Typecheck with: tsc -p ${out}`);
  });

cli
  .command('test', 'Render every deck in a headless browser and check it with axe')
  .option('--a11y <level>', 'Fail on axe issues at this impact or worse, or "off"', {
    default: 'serious',
  })
  .option('--concurrency <n>', 'Previews checked at the same time', { default: 4 })
  .option('--timeout <ms>', 'How long a preview may take to render', { default: 15000 })
  .action(
    async (
      options: CommonOptions & {
        a11y: string;
        concurrency: number | string;
        timeout: number | string;
      },
    ) => {
      const a11y = options.a11y === 'off' ? false : (options.a11y as Impact);
      if (a11y !== false && !IMPACTS.includes(a11y))
        fail(`--a11y must be one of ${IMPACTS.join(', ')} or off`);
      const root = projectRoot(options.root);
      const { config } = await loadShowdeckConfig(root, options.config);
      const { manifest } = await buildManifest(config, { includeDrafts: false });
      const targets = testTargets(manifest, config);
      if (targets.length === 0) {
        console.log('No decks to test.');
        return;
      }
      const server = await createServer(
        viteConfig(options, { logLevel: 'silent', server: { port: 0, hmr: false } }),
      );
      await server.listen();
      const address = server.httpServer?.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      try {
        console.log(`Checking ${String(targets.length)} previews…`);
        const results = await runTests({
          origin: `http://localhost:${String(port)}`,
          targets,
          a11y,
          concurrency: Number(options.concurrency),
          timeout: Number(options.timeout),
        });
        const { text, failed } = report(results);
        console.log(text);
        process.exitCode = failed > 0 ? 1 : 0;
      } finally {
        await server.close();
      }
    },
  );

cli.help();
cli.version(ownVersion());

try {
  cli.parse(process.argv, { run: false });
  // cac already printed the version or the help for these.
  if (cli.options.version || cli.options.help) process.exit(0);
  if (!cli.matchedCommand) {
    cli.outputHelp();
    process.exit(cli.args.length > 0 ? 1 : 0);
  }
  await cli.runMatchedCommand();
} catch (e) {
  fail(e);
}
