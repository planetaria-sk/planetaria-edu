// Owner rule: no link to an AI session; the hook pre-push, the second half of its tests.
import { describe, it, expect } from 'vitest';
import {
  LINK,
  NONE,
  clearRepositoriesAfterEach,
  expectAccepted,
  expectRejected,
  repository,
} from '../_helpers/guard-repository.js';

clearRepositoriesAfterEach();

describe('policy: pre-push refuses session links, the rest', () => {
  /** A repository whose base commit the remote already has. */
  function pushed(message = 'chore: base') {
    const repo = repository();
    repo.write('a.txt', 'one\n');
    const base = repo.commit(message);
    repo.git('update-ref', 'refs/remotes/origin/main', base);
    return { repo, base };
  }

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
