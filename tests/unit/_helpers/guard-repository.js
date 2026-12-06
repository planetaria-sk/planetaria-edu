// The scratch repository of the tests of the guard hooks (session links).
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect } from 'vitest';
import { ROOT } from './scan.js';

// Owner rule: no link to an AI session in any commit message or tracked file. The hooks run
// here in a scratch repository, with a stand-in denylist. The link is put together from parts,
// so that this file does not hold the text it tests for.
export const LINK = ['https://claude', 'ai/code/session_example'].join('.');
export const REJECTED = new RegExp(['claude', 'ai/'].join('[.]'), 'i');
export const NONE = '0'.repeat(40);
export const GUARD_FILES = [
  '.repo-visibility',
  'scripts/guard.sh',
  'scripts/hooks/commit-msg',
  'scripts/hooks/pre-push',
];

/** @type {string[]} */
const scratch = [];
/** Call once in a test file that makes repositories: clears them away after each test. */
export function clearRepositoriesAfterEach() {
  afterEach(() => {
    while (scratch.length) rmSync(scratch.pop(), { recursive: true, force: true });
  });
}

/** A repository holding a copy of the guard, cut off from the machine's git configuration. */
export function repository() {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'));
  const outside = mkdtempSync(join(tmpdir(), 'guard-list-'));
  scratch.push(dir, outside);
  const denylist = join(outside, 'denylist.txt');
  writeFileSync(denylist, 'zzz-stand-in-term\n');
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))),
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    // A UTF-8 locale, as on a developer's machine: the guard must not depend on it.
    LC_ALL: 'en_US.UTF-8',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
    PLANETARIA_DENYLIST: denylist,
  };
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  for (const file of GUARD_FILES) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    copyFileSync(join(ROOT, file), join(dir, file));
    chmodSync(join(dir, file), 0o755);
  }
  const write = (name, content) => writeFileSync(join(dir, name), content);
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  const hook = (name, args, input) =>
    spawnSync(join(dir, 'scripts/hooks', name), args, {
      cwd: dir,
      env,
      input,
      encoding: 'utf8',
    });
  return {
    git,
    write,
    commit,
    message(text) {
      write('message.txt', text);
      return hook('commit-msg', ['message.txt']);
    },
    /** Pushes `local` over `remote`; NONE as `remote` is a branch the remote does not have. */
    push(local, remote) {
      return this.pushAll([[local, remote]]);
    },
    /** One push of several refs, as git hands them to the hook: a line each. */
    pushAll(refs) {
      const lines = refs.map(
        ([local, remote], i) => `refs/heads/work${i} ${local} refs/heads/work${i} ${remote}\n`,
      );
      return hook('pre-push', ['origin', 'https://example.invalid/repo.git'], lines.join(''));
    },
  };
}

export function expectRejected(result) {
  expect(result.stderr).toMatch(/guard: BLOCKED - session link/);
  expect(result.status).toBe(1);
}

export function expectAccepted(result) {
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
}
