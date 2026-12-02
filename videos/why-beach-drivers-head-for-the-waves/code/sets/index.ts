import type { SetBuilder } from "./types";
import { camp } from "./camp";
import { rail } from "./rail";
import { tide } from "./tide";
// "Why He Took His Car Battery to Bed" (2026-11-28): one set file, three zones (the truck lot, the bunkhouse, the mess hall).
// "Why He Kept His Tracks on Fire All Night" (p16): one set (rail), four places.
// "Why Beach Drivers Head for the Waves" (p17): one set (tide), four places (beach, cab, ramp, sand).
export const SET_BUILDERS: Record<string, SetBuilder> = { tide };
