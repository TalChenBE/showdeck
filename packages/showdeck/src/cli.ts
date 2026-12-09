import { resolve } from 'node:path';
import { cac } from 'cac';
import { build, createServer, preview, type InlineConfig } from 'vite';
import {
  buildManifest,
  loadShowdeckConfig,
  showdeck,
  writeDecksTsconfig,
} from '@showdeck/vite-plugin';

interface CommonOptions {
  config?: string;
  root?: string;
  base?: string;
}

function viteConfig(options: CommonOptions, extra: InlineConfig = {}): InlineConfig {
  const root = resolve(options.root ?? process.cwd());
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
    const root = resolve(options.root ?? process.cwd());
    const { config } = await loadShowdeckConfig(root, options.config);
    const { files } = await buildManifest(config, { includeDrafts: true });
    const out = writeDecksTsconfig(config.root, files.variants.values());
    console.log(`Wrote ${out}. Typecheck with: tsc -p ${out}`);
  });

cli.help();
cli.version('0.0.0');

try {
  cli.parse(process.argv, { run: false });
  if (!cli.matchedCommand) {
    cli.outputHelp();
    process.exit(cli.args.length > 0 ? 1 : 0);
  }
  await cli.runMatchedCommand();
} catch (e) {
  fail(e);
}
