import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  GUARD_FILES,
  LINK,
  NONE,
  REJECTED,
  clearRepositoriesAfterEach,
  expectAccepted,
  expectRejected,
  repository,
} from '../_helpers/guard-repository.js';
import { ROOT, read } from '../_helpers/scan.js';

// Owner rule: no link to an AI session in any commit message or tracked file; see the helper.
// The tests of the pre-push hook are in session-links-push.test.js and session-links-push-more.test.js,
// so that no file is long; the tests of the repository itself below read all three.
clearRepositoriesAfterEach();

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
  it('the hooks, the guard and these tests do not hold the rejected text', () => {
    const files = [
      ...GUARD_FILES,
      'tests/unit/_helpers/guard-repository.js',
      'tests/unit/policy/session-links.test.js',
      'tests/unit/policy/session-links-push.test.js',
      'tests/unit/policy/session-links-push-more.test.js',
    ];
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
