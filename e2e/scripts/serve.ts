/** Starts a dev or preview server for the smoke scripts, and stops it with everything it started. */
import { execSync, spawn } from 'node:child_process';

const windows = process.platform === 'win32';

/** Runs a command in the background and resolves with the first URL it prints. */
export function serve(command: string, cwd: string): Promise<{ url: string; stop: () => void }> {
  const child = spawn(command, {
    cwd,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    // Its own process group, so stop() ends pnpm and the server it started, not just the shell.
    detached: !windows,
  });
  const stop = () => {
    if (child.pid === undefined) return;
    try {
      if (windows) execSync(`taskkill /pid ${String(child.pid)} /T /F`, { stdio: 'ignore' });
      else process.kill(-child.pid, 'SIGTERM');
    } catch {
      // Already gone, or part of the tree exited while taskkill walked it. Either way it's
      // stopped: a failed cleanup must not fail a check that passed.
    }
  };
  return new Promise((ok, fail) => {
    let output = '';
    const timer = setTimeout(() => {
      stop();
      fail(new Error(`"${command}" printed no URL in 180 s:\n${output}`));
    }, 180_000);
    const onData = (chunk: Buffer) => {
      const text = chunk.toString();
      output += text;
      process.stdout.write(text);
      // eslint-disable-next-line no-control-regex
      const url = /Local:\s+(http:\/\/\S+?)\/?(\s|$)/.exec(output.replace(/\x1b\[[0-9;]*m/g, ''));
      if (url?.[1]) {
        clearTimeout(timer);
        ok({ url: url[1], stop });
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      if (signal) return; // stopped by stop()
      fail(new Error(`"${command}" exited with ${String(code)}:\n${output}`));
    });
  });
}
