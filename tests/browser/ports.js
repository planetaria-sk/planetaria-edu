// Ports of the servers the browser tests start. They are deliberately NOT the ports of the
// documented manual preview (4173 and 4174, see README), so a preview that is running never
// collides with the gate, and a stale server can never satisfy it (reuseExistingServer is off).
export const TEST_ROOT_PORT = 4373; // repository root served at /
export const TEST_SUBPATH_PORT = 4374; // repository root served only under /sub/path/
