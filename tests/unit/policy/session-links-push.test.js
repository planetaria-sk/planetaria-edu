// Owner rule: no link to an AI session; the hook pre-push, the first half of its tests.
import { describe, it } from 'vitest';
import {
  LINK,
  NONE,
  clearRepositoriesAfterEach,
  expectRejected,
  repository,
} from '../_helpers/guard-repository.js';

clearRepositoriesAfterEach();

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

  const REMOTES = [
    ['a branch the remote has', false],
    ['a new branch', true],
  ];

  it.each(REMOTES)(
    'rejects a link in the message of an earlier commit of the push, on %s',
    (_name, isNew) => {
      const inMessage = pushed();
      inMessage.repo.commit(`feat: first\n\n${LINK}`);
      const later = inMessage.repo.commit('feat: second');
      expectRejected(inMessage.repo.push(later, isNew ? NONE : inMessage.base));
    },
  );

  // Added and taken out again: the history still holds it.
  it.each(REMOTES)(
    'rejects a link in a line of an earlier commit of the push, on %s',
    (_name, isNew) => {
      const inLine = pushed();
      inLine.repo.write('b.txt', `${LINK}\n`);
      inLine.repo.commit('feat: first');
      inLine.repo.write('b.txt', 'clean\n');
      const head = inLine.repo.commit('feat: second');
      expectRejected(inLine.repo.push(head, isNew ? NONE : inLine.base));
    },
  );
});
