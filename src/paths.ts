import * as os from 'os';
import * as path from 'path';

/** Where akk-stack keeps EQEmu's zone maps if you cloned it into your home folder. */
export const MAPS_PATH = path.join(os.homedir(), 'akk-stack/server/maps/legacy/base');

/** Generated pages are saved in the repo root, from both src/ (ts-node) and dist/. */
export const OUTPUT_PATH = path.join(__dirname, '..');
