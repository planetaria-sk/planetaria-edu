// The span of the launch-window tests: 2000 to 2050, and the end of the planet model.
import { at } from './orbit.js';

export const START_TIME = at(2000, 1, 1);
export const END_TIME = at(2050, 1, 1);
export const MODEL_END_TIME = at(2051, 1, 1); // the validity of the planet positions
