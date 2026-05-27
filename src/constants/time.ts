/**
 * Named time constants — eliminates magic numbers throughout the codebase.
 * All values are in milliseconds unless the variable name says otherwise.
 */

/** Office check-in cut-off: after this hour (24h) check-in is considered late */
export const OFFICE_START_HOUR = 9;

/** Office end hour (24h): after this check-out is considered overtime */
export const OFFICE_END_HOUR = 17;

/** Maximum break duration in hours */
export const MAX_BREAK_DURATION_HOURS = 1;

/** Maximum number of breaks allowed per day */
export const MAX_BREAKS_PER_DAY = 4;

/** PIN expiry: 10 minutes */
export const PIN_EXPIRY_MS = 10 * 60 * 1000;

/** JWT / cookie lifetime: 1 day */
export const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000;
