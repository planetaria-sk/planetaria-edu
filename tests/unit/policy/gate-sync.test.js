import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';
import config from '../../../vitest.config.js';

// The five gate commands, in order. scripts/gates.sh, the "Verify (Full Gate)" section of
// CLAUDE.md and the "# gate:" header of the CI workflow must list exactly these.
const GATE = [
  'npx prettier --check .',
  'npx eslint .',
  'npx tsc --noEmit -p tsconfig.json',
  'npx vitest run --coverage',
  'npx playwright test',
];

function gatesFromScript() {
  const text = read(join(ROOT, 'scripts/gates.sh'));
  const block = text.match(/GATES=\(([\s\S]*?)\n\)/);
  if (!block) return [];
  return [...block[1].matchAll(/^\s*"(.*)"\s*$/gm)].map((m) => m[1]);
}

function gatesFromClaudeMd() {
  const text = read(join(ROOT, 'CLAUDE.md'));
  const section = text.split(/^## /m).find((s) => s.startsWith('Verify (Full Gate)'));
  const code = section?.match(/```[a-z]*\n([\s\S]*?)```/);
  return code
    ? code[1]
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
    : [];
}

function gatesFromCi() {
  const text = read(join(ROOT, '.github/workflows/ci.yml'));
  return [...text.matchAll(/^#\s*gate:\s*(.+)$/gm)].map((m) => m[1].trim());
}

describe('gate: one list in three places', () => {
  it('scripts/gates.sh lists the gate commands in order', () => {
    expect(gatesFromScript()).toEqual(GATE);
  });

  it('the Verify (Full Gate) section of CLAUDE.md lists exactly the same commands', () => {
    expect(gatesFromClaudeMd()).toEqual(GATE);
  });

  it('the CI workflow lists the same commands in its header and runs the gate script', () => {
    expect(gatesFromCi()).toEqual(GATE);
    const ci = read(join(ROOT, '.github/workflows/ci.yml'));
    expect(ci).toMatch(/run:\s*bash scripts\/test-all\.sh/);
  });

  it('CI runs on push and on pull request', () => {
    const ci = read(join(ROOT, '.github/workflows/ci.yml'));
    expect(ci).toMatch(/^on:[\s\S]*\bpush:/m);
    expect(ci).toMatch(/^on:[\s\S]*\bpull_request:/m);
  });

  it('CI installs the Playwright browser as a setup step, not as a gate command', () => {
    const ci = read(join(ROOT, '.github/workflows/ci.yml'));
    expect(ci).toMatch(/npx playwright install[^\n]*chromium/);
    expect(GATE.join('\n')).not.toContain('playwright install');
  });

  it('CI runs `npm ci` and uses the pinned Node version', () => {
    const ci = read(join(ROOT, '.github/workflows/ci.yml'));
    expect(ci).toMatch(/run:\s*npm ci/);
    expect(ci).toMatch(/node-version-file:\s*\.nvmrc/);
    const pkg = JSON.parse(read(join(ROOT, 'package.json')));
    expect(read(join(ROOT, '.nvmrc')).trim()).toBe(pkg.engines.node);
  });
});

describe('gate: test-all.sh', () => {
  it('still refuses to report green when the gate list is empty', () => {
    const dir = mkdtempSync(join(tmpdir(), 'c1-gate-'));
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(join(ROOT, 'scripts/test-all.sh'), join(dir, 'scripts/test-all.sh'));
    writeFileSync(join(dir, 'scripts/gates.sh'), 'GATES=()\n');
    const r = spawnSync('bash', ['scripts/test-all.sh'], { cwd: dir, encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('unfilled');
  });

  it('stops at the first failing gate command', () => {
    const dir = mkdtempSync(join(tmpdir(), 'c1-gate-'));
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(join(ROOT, 'scripts/test-all.sh'), join(dir, 'scripts/test-all.sh'));
    writeFileSync(
      join(dir, 'scripts/gates.sh'),
      'GATES=(\n  "false"\n  "echo SHOULD-NOT-RUN"\n)\n',
    );
    const r = spawnSync('bash', ['scripts/test-all.sh'], { cwd: dir, encoding: 'utf8' });
    expect(r.status).not.toBe(0);
    expect(r.stdout).not.toContain('SHOULD-NOT-RUN');
  });
});

describe('gate: coverage is enforced', () => {
  it('the Vitest config requires 100% lines over site/lib/core/', () => {
    expect(config.test.coverage.thresholds.lines).toBe(100);
    expect(config.test.coverage.include).toContain('site/lib/core/**/*.js');
  });
});

// Snapshot of .claude/settings.json permissions before chore c1. c1 may only add allow rules.
const BEFORE = {
  allow: [
    'Bash(bash scripts/test-all.sh*)',
    'Bash(bash scripts/setup-hooks.sh)',
    'Bash(git status*)',
    'Bash(git diff*)',
    'Bash(git log*)',
    'Bash(git show*)',
    'Bash(git remote -v)',
    'Bash(git add *)',
    'Bash(git commit *)',
    'Bash(git branch *)',
    'Bash(git switch *)',
    'Bash(git worktree list*)',
    'Bash(git worktree add *)',
    'Bash(mkdir *)',
    'Bash(touch *)',
    'Bash(grep *)',
    'Bash(rg *)',
    'Bash(find *)',
    'Bash(ls *)',
    'Bash(cat *)',
    'Bash(head *)',
    'Bash(tail *)',
    'Bash(wc *)',
    'Bash(jq *)',
  ],
  ask: [
    'Bash(git push *)',
    'Bash(git push)',
    'Bash(git merge *)',
    'Bash(git tag *)',
    'Bash(git branch -D *)',
    'Bash(git worktree remove *)',
    'Bash(gh *)',
  ],
  deny: [
    'Bash(sudo *)',
    'Bash(rm -rf*)',
    'Bash(rm -fr*)',
    'Bash(rm -r *)',
    'Bash(rm --recursive*)',
    'Bash(git push --force*)',
    'Bash(git push *--force*)',
    'Bash(git push -f*)',
    'Bash(git push * -f)',
    'Bash(git *--no-verify*)',
    'Bash(git commit * -n *)',
    'Bash(git config core.hooksPath*)',
    'Bash(git reset --hard*)',
    'Bash(git reset * --hard*)',
    'Bash(git checkout -- *)',
    'Bash(git checkout .)',
    'Bash(git checkout -f*)',
    'Bash(git checkout --force*)',
    'Bash(git restore *)',
    'Bash(git clean *)',
    'Bash(git stash drop*)',
    'Bash(git stash clear*)',
    'Bash(git filter-branch*)',
    'Bash(git filter-repo*)',
    'Bash(gh repo edit*)',
    'Bash(gh repo delete*)',
    'Bash(gh api * -X DELETE*)',
    'Bash(gh api -X DELETE*)',
    'Bash(curl * | *)',
    'Bash(curl *|*)',
    'Bash(wget * | *)',
    'Bash(cat *.env*)',
    'Read(.env)',
    'Read(.env.local)',
  ],
};

describe('settings: .claude/settings.json', () => {
  const settings = JSON.parse(read(join(ROOT, '.claude/settings.json')));
  const perms = settings.permissions;

  it('keeps every allow, ask and deny entry it had before this chore', () => {
    for (const tier of ['allow', 'ask', 'deny']) {
      for (const rule of BEFORE[tier]) expect(perms[tier], `${tier}: ${rule}`).toContain(rule);
    }
    expect(perms.defaultMode).toBe('default');
  });

  it('gains allow rules for the recurring commands only', () => {
    const added = perms.allow.filter((r) => !BEFORE.allow.includes(r));
    expect(added.sort()).toEqual(
      [
        'Bash(npx eslint*)',
        'Bash(npx playwright test*)',
        'Bash(npx prettier --check*)',
        'Bash(npx tsc --noEmit*)',
        'Bash(npx vitest*)',
      ].sort(),
    );
    expect(perms.ask).toEqual(BEFORE.ask);
    expect(perms.deny).toEqual(BEFORE.deny);
  });
});
