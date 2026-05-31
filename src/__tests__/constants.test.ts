import {
	OFFICE_START_HOUR,
	OFFICE_END_HOUR,
	MAX_BREAK_DURATION_HOURS,
	MAX_BREAKS_PER_DAY,
	PIN_EXPIRY_MS,
	TOKEN_EXPIRY_MS,
} from "../constants/time";

describe("time constants", () => {
	it("OFFICE_START_HOUR should be 9 (9:00 AM)", () => {
		expect(OFFICE_START_HOUR).toBe(9);
	});

	it("OFFICE_END_HOUR should be 17 (5:00 PM)", () => {
		expect(OFFICE_END_HOUR).toBe(17);
	});

	it("MAX_BREAK_DURATION_HOURS should be 1", () => {
		expect(MAX_BREAK_DURATION_HOURS).toBe(1);
	});

	it("MAX_BREAKS_PER_DAY should be 4", () => {
		expect(MAX_BREAKS_PER_DAY).toBe(4);
	});

	it("PIN_EXPIRY_MS should be 10 minutes (not 130000ms = 2m10s)", () => {
		const tenMinutes = 10 * 60 * 1000;
		expect(PIN_EXPIRY_MS).toBe(tenMinutes);
		// Verify old value (130000ms = 2min10sec) is NOT being used
		expect(PIN_EXPIRY_MS).not.toBe(130000);
	});

	it("TOKEN_EXPIRY_MS should be 24 hours", () => {
		const oneDay = 24 * 60 * 60 * 1000;
		expect(TOKEN_EXPIRY_MS).toBe(oneDay);
	});
});
