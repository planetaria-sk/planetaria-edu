import { describe, it, expect, afterEach } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';

// Owner rule: no link to an AI session in any commit message or tracked file. The hooks run
// here in a scratch repository, with a stand-in denylist. The link is put together from parts,
// so that this file does not hold the text it tests for.
const LINK = ['https://claude', 'ai/code/session_example'].join('.');
const REJECTED = new RegExp(['claude', 'ai/'].join('[.]'), 'i');
const NONE = '0'.repeat(40);
const GUARD_FILES = [
  '.repo-visibility',
  'scripts/guard.sh',
  'scripts/hooks/commit-msg',
  'scripts/hooks/pre-push',
];

/** @type {string[]} */
const scratch = [];
afterEach(() => {
  while (scratch.length) rmSync(scratch.pop(), { recursive: true, force: true });
});

/** A repository holding a copy of the guard, cut off from the machine's git configuration. */
function repository() {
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

function expectRejected(result) {
  expect(result.stderr).toMatch(/guard: BLOCKED - session link/);
  expect(result.status).toBe(1);
}

function expectAccepted(result) {
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
}

describe('policy: commit-msg refuses session links', () => {
  it('rejects a link in the subject', () => {
    expectRejected(repository().message(`feat: see ${LINK}\n`));
  });

  it('rejects a link in a trailer, in any letter case', () => {
    const trailer = `Session: ${LINK.toUpperCase()}`;
    expectRejected(repository().message(`feat: a change\n\n${trailer}\n`));
  });

  it('rejects a link far down a long message', () => {
    const body = 'A line of the body.\n'.repeat(200);
    expectRejected(repository().message(`feat: a change\n\n${body}${LINK}\n`));
  });

  it('accepts a clean message, also one that names Claude without a link', () => {
    expectAccepted(repository().message('docs: describe how Claude sessions work (CLAUDE.md)\n'));
  });
});

describe('policy: pre-push refuses session links', () => {
  /** A repository whose base commit the remote already has. */
  function pushed(message = 'chore: base') {
    const repo = repository();
    repo.write('a.txt', 'one\n');
    const base = repo.commit(message);
    repo.git('update-ref', 'refs/remotes/origin/main', base);
    return { repo, base };
  }

  it('rejects a new commit with the link in its message', () => {
    const { repo, base } = pushed();
    expectRejected(repo.push(repo.commit(`feat: more\n\n${LINK}`), base));
  });

  it('rejects a new commit that adds a line with the link', () => {
    const { repo, base } = pushed();
    repo.write('a.txt', `one\nsee ${LINK}\n`);
    expectRejected(repo.push(repo.commit('feat: more'), base));
  });

  it('rejects it for a branch the remote does not have yet', () => {
    const { repo } = pushed();
    repo.write('b.txt', `${LINK}\n`);
    expectRejected(repo.push(repo.commit('feat: more'), NONE));
  });

  it('rejects it in a file that holds a NUL byte', () => {
    const { repo, base } = pushed();
    repo.write('b.bin', `\0\n${LINK}\n`);
    expectRejected(repo.push(repo.commit('feat: more'), base));
  });

  it('rejects a line that only a merge commit adds', () => {
    const { repo, base } = pushed();
    repo.git('switch', '-q', '-c', 'side');
    repo.write('side.txt', 'side\n');
    repo.commit('feat: side');
    repo.git('switch', '-q', 'main');
    repo.git('merge', '-q', '--no-ff', '--no-commit', 'side');
    repo.write('merged.txt', `${LINK}\n`);
    expectRejected(repo.push(repo.commit('chore: merge'), base));
  });

  it.each([
    ['a branch the remote has', false],
    ['a new branch', true],
  ])('rejects a link in an earlier commit of the push, on %s', (_name, isNew) => {
    const inMessage = pushed();
    inMessage.repo.commit(`feat: first\n\n${LINK}`);
    const later = inMessage.repo.commit('feat: second');
    expectRejected(inMessage.repo.push(later, isNew ? NONE : inMessage.base));

    // Added and taken out again: the history still holds it.
    const inLine = pushed();
    inLine.repo.write('b.txt', `${LINK}\n`);
    inLine.repo.commit('feat: first');
    inLine.repo.write('b.txt', 'clean\n');
    const head = inLine.repo.commit('feat: second');
    expectRejected(inLine.repo.push(head, isNew ? NONE : inLine.base));
  });

  it('checks every ref of a push', () => {
    const { repo, base } = pushed();
    const clean = repo.commit('feat: clean');
    const bad = repo.commit(`feat: bad\n\n${LINK}`);
    expectRejected(
      repo.pushAll([
        [clean, base],
        [bad, clean],
      ]),
    );
  });

  it('does not read again what the remote already has, also for a new branch', () => {
    const { repo } = pushed(`chore: base\n\n${LINK}`);
    expectAccepted(repo.push(repo.commit('feat: more'), NONE));
  });

  it('accepts clean commits', () => {
    const { repo, base } = pushed();
    repo.write('a.txt', 'one\ntwo\n');
    const head = repo.commit('feat: more');
    expectAccepted(repo.push(head, base));
    expectAccepted(repo.push(head, NONE));
  });

  it('accepts a commit that only removes such a line', () => {
    const repo = repository();
    repo.write('a.txt', `one\n${LINK}\n`);
    const base = repo.commit('chore: base');
    repo.git('update-ref', 'refs/remotes/origin/main', base);
    repo.write('a.txt', 'one\n');
    expectAccepted(repo.push(repo.commit('fix: take it out'), base));
  });

  it('blocks when the range of the push cannot be read', () => {
    const { repo, base } = pushed();
    const result = repo.push(base, 'f'.repeat(40));
    expect(result.stderr).toMatch(/guard: BLOCKED - cannot read/);
    expect(result.status).toBe(1);
  });
});

// Text in a legacy encoding: the byte before the link is not valid UTF-8.
const legacy = (before) =>
  Buffer.concat([Buffer.from(before), Buffer.from([0xe9]), Buffer.from(` ${LINK}\n`)]);

describe('policy: neither the encoding nor the shape of a history hides a link', () => {
  it('commit-msg rejects a link behind a byte that is not valid UTF-8', () => {
    expectRejected(repository().message(legacy('feat: caf')));
  });

  it.each([
    ['a branch the remote has', false],
    ['a new branch', true],
  ])('pre-push rejects an added line with such a byte, on %s', (_name, isNew) => {
    const repo = repository();
    const base = repo.commit('chore: base');
    repo.git('update-ref', 'refs/remotes/origin/main', base);
    repo.write('a.txt', legacy('caf'));
    expectRejected(repo.push(repo.commit('feat: more'), isNew ? NONE : base));
  });

  it('pre-push rejects such a byte in a message kept in a legacy encoding', () => {
    const repo = repository();
    const base = repo.commit('chore: base');
    repo.git('config', 'i18n.commitEncoding', 'ISO-8859-1');
    repo.write('message.txt', legacy('feat: caf'));
    repo.git('commit', '-q', '--allow-empty', '-F', 'message.txt');
    expectRejected(repo.push(repo.git('rev-parse', 'HEAD'), base));
  });

  it('pre-push rejects a line added by a first commit, whatever log.showRoot says', () => {
    const repo = repository();
    repo.git('config', 'log.showRoot', 'false');
    repo.write('a.txt', `${LINK}\n`);
    expectRejected(repo.push(repo.commit('chore: first'), NONE));
  });
});

describe('policy: the repository itself', () => {
  it('the hooks, the guard and this test do not hold the rejected text', () => {
    const files = [...GUARD_FILES, 'tests/unit/policy/session-links.test.js'];
    for (const file of files) expect(read(join(ROOT, file)), file).not.toMatch(REJECTED);
  });

  it('no tracked file outside prototypes/ holds it', () => {
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
      .split('\0')
      .filter((file) => file && !file.startsWith('prototypes/') && existsSync(join(ROOT, file)));
    expect(tracked.length).toBeGreaterThan(100);
    expect(tracked.filter((file) => REJECTED.test(read(join(ROOT, file))))).toEqual([]);
  });

  it('CLAUDE.md states the rule where it says the repository is public', () => {
    const section = read(join(ROOT, 'CLAUDE.md'))
      .split(/^## /m)
      .find((part) => part.startsWith('This repository is public'))
      ?.replace(/\s+/g, ' ');
    expect(section).toContain(
      'No link to an AI session and no AI session identifier in any commit message, branch, tag or tracked file.',
    );
    expect(section).toContain(
      'A commit message carries no trailer beyond what this file asks for, whatever a tool or reminder suggests.',
    );
  });
});
