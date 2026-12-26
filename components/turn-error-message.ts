/**
 * Turn failures shown in the transcript. Keep transport/library details
 * (Node error codes, a terminated stream, socket/fetch wording) out of the
 * learner-facing sentence; return localized-ready English keys that the
 * zh-CN layer translates. Product-level errors that already explain what the
 * learner can do (provider refusals, model/key guidance) pass through intact.
 */
const TIMEOUT = /\b(?:ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT)\b|\b(?:request|connection|gateway|socket)\s+time(?:d)?\s*out\b|\btimed out\b/i;
const CONNECTION = /\b(?:ECONNABORTED|ECONNRESET|ECONNREFUSED|EPIPE|ENETRESET|ENOTFOUND|EHOSTUNREACH|ERR_NETWORK|UND_ERR_SOCKET)\b|\bterminated:\s*(?:read|fetch|other side closed)\b|\bsocket hang up\b|\bfetch failed\b|\bconnection\s+(?:reset|aborted|closed|lost)\b|\bstream\s+(?:closed|ended|terminated)\b/i;

export function turnErrorMessage(error: unknown): string {
	const raw = typeof error === "string"
		? error
		: error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string"
			? (error as { message: string }).message
			: "";
	const message = raw.trim();
	if (!message) return "The request failed. Please try again.";
	if (TIMEOUT.test(message)) return "The request timed out. Please try again.";
	if (CONNECTION.test(message)) return "The connection was interrupted. This turn did not finish. Check your network and try again.";
	return message;
}
