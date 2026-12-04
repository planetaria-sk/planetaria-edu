// Ports of the servers the browser tests start. They are deliberately NOT the ports of the
// documented manual preview (4173 and 4174, see README), so a preview that is running never
// collides with the gate, and a stale server can never satisfy it (reuseExistingServer is off).
//
// The pair follows from the name of the checkout's directory, so that sessions working in two
// worktrees can run the browser tests at the same time. The primary checkout (and CI) keeps the
// ports it always had. Two names can land on the same pair; the servers then fail to start, and
// one of the sessions sets the environment variables below.
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const PRIMARY_DIRECTORY = 'planetaria-edu';
export const PRIMARY_PORTS = Object.freeze({ root: 4373, subpath: 4374 });
/** The ports of all other checkouts: pairs of an even port and the one after it. */
export const PORT_RANGE = Object.freeze({ first: 4400, last: 4999 });

const ROOT_VARIABLE = 'PLANETARIA_TEST_ROOT_PORT';
const SUBPATH_VARIABLE = 'PLANETARIA_TEST_SUBPATH_PORT';

/** 32-bit FNV-1a. */
function hash(/** @type {string} */ text) {
  let value = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    value = Math.imul(value ^ byte, 0x01000193) >>> 0;
  }
  return value;
}

/** @param {string} name Directory name of a checkout. */
function derived(name) {
  if (name === PRIMARY_DIRECTORY) return PRIMARY_PORTS;
  const pairs = (PORT_RANGE.last - PORT_RANGE.first + 1) / 2;
  const root = PORT_RANGE.first + 2 * (hash(name) % pairs);
  return { root, subpath: root + 1 };
}

/**
 * @param {string} variable
 * @param {string | undefined} text
 * @param {number} otherwise
 */
function chosen(variable, text, otherwise) {
  if (text === undefined) return otherwise;
  const port = Number(text);
  if (!/^\d+$/.test(text) || port < 1024 || port > 65535) {
    throw new RangeError(`${variable} must be a port from 1024 to 65535, got "${text}"`);
  }
  return port;
}

/**
 * @param {string} directory Path of a checkout.
 * @param {Record<string, string | undefined>} env
 * @returns {{ root: number, subpath: number }}
 */
export function portsFor(directory, env) {
  const own = derived(basename(directory));
  const root = chosen(ROOT_VARIABLE, env[ROOT_VARIABLE], own.root);
  const subpath = chosen(SUBPATH_VARIABLE, env[SUBPATH_VARIABLE], own.subpath);
  if (root === subpath) throw new RangeError(`the two test ports must differ, both are ${root}`);
  return { root, subpath };
}

export const {
  root: TEST_ROOT_PORT, // repository root served at /
  subpath: TEST_SUBPATH_PORT, // repository root served only under /sub/path/
} = portsFor(fileURLToPath(new URL('../../', import.meta.url)), process.env);
