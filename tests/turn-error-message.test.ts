import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { turnErrorMessage } from "../components/turn-error-message.ts";

describe("turnErrorMessage", () => {
	it("maps raw terminated-read / socket failures to a retryable connection sentence", () => {
		const expected = "The connection was interrupted. This turn did not finish. Check your network and try again.";
		for (const raw of [
			"terminated: read ECONNABORTED",
			"Error: read ECONNRESET",
			"socket hang up",
			"fetch failed",
			"terminated: fetch",
			"UND_ERR_SOCKET",
		]) {
			assert.equal(turnErrorMessage({ message: raw }), expected, raw);
			assert.equal(turnErrorMessage(raw), expected, raw);
		}
	});

	it("maps timeouts separately and lets them win over generic network codes", () => {
		assert.equal(turnErrorMessage("request timed out"), "The request timed out. Please try again.");
		assert.equal(turnErrorMessage("connect ETIMEDOUT"), "The request timed out. Please try again.");
		assert.equal(turnErrorMessage("terminated: read ETIMEDOUT"), "The request timed out. Please try again.");
	});

	it("keeps actionable product refusals instead of flattening every error", () => {
		const refusal = "Antigravity requires enabling the tool in your subscription; pick another model.";
		assert.equal(turnErrorMessage({ message: refusal }), refusal);
	});

	it("uses the generic retry sentence for an empty or non-text error", () => {
		assert.equal(turnErrorMessage(undefined), "The request failed. Please try again.");
		assert.equal(turnErrorMessage({ message: "   " }), "The request failed. Please try again.");
	});
});
