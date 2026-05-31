import {
	hashPassword,
	comparePassword,
	createToken,
	verifyToken,
	generateTempPassword,
} from "../utils/auth.helper";

// Mock config for tests
jest.mock("../config/config", () => ({
	config: {
		jwt: { secret: "test-secret-key-for-jest" },
		isProduction: false,
		cookieDomain: "localhost",
	},
}));

describe("auth.helper", () => {
	describe("hashPassword", () => {
		it("should return a bcrypt hash (not plain text)", async () => {
			const password = "myPassword123";
			const hash = await hashPassword(password);

			expect(hash).not.toBe(password);
			expect(hash).toMatch(/^\$2[ab]\$10\$/); // bcrypt hash format
		});

		it("should produce different hashes for the same password (salt)", async () => {
			const password = "samePassword";
			const hash1 = await hashPassword(password);
			const hash2 = await hashPassword(password);

			expect(hash1).not.toBe(hash2);
		});
	});

	describe("comparePassword", () => {
		it("should return true for matching password and hash", async () => {
			const password = "correctPassword";
			const hash = await hashPassword(password);

			const result = await comparePassword(password, hash);
			expect(result).toBe(true);
		});

		it("should return false for wrong password", async () => {
			const hash = await hashPassword("correctPassword");
			const result = await comparePassword("wrongPassword", hash);

			expect(result).toBe(false);
		});
	});

	describe("createToken + verifyToken", () => {
		it("should create and verify a valid JWT token", () => {
			const payload = { userId: "abc123", role: "employee" };
			const token = createToken(payload);

			expect(typeof token).toBe("string");
			expect(token.split(".")).toHaveLength(3); // JWT has 3 parts

			const decoded = verifyToken(token) as any;
			expect(decoded.userId).toBe("abc123");
			expect(decoded.role).toBe("employee");
		});

		it("should throw on invalid/tampered token", () => {
			expect(() => verifyToken("not.a.valid.token")).toThrow();
		});
	});

	describe("generateTempPassword", () => {
		it("should generate a string with @ separator", () => {
			const pass = generateTempPassword();
			expect(pass).toContain("@");
		});

		it("should generate different passwords each call", () => {
			const pass1 = generateTempPassword();
			const pass2 = generateTempPassword();
			expect(pass1).not.toBe(pass2);
		});

		it("should never produce the predictable FirstName@123 format", () => {
			for (let i = 0; i < 20; i++) {
				const pass = generateTempPassword();
				// Old format was e.g. "Prasish@123" — 3-digit number after @
				expect(pass).not.toMatch(/^[A-Z][a-z]+@123$/);
			}
		});

		it("should have minimum 12 characters", () => {
			for (let i = 0; i < 10; i++) {
				const pass = generateTempPassword();
				expect(pass.length).toBeGreaterThanOrEqual(12);
			}
		});
	});
});
