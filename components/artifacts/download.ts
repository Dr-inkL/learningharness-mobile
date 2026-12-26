/**
 * Artifact download helpers (release polish, 2026-10-07): the tiny
 * save-a-blob seam shared by the demo + figure cards, plus the filename
 * slug. The slug is pure (test-pinned); downloadFile touches the DOM and
 * only runs on click.
 */

/** Slugify a demo title into a filename stem — lowercase, accents folded,
 *  runs of non-alphanumerics collapsed to "-", trimmed, capped at 64
 *  chars. Empty/fully-symbolic titles fall back to "demo". */
export function slugFilename(title: string): string {
	const slug = title
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 64);
	return slug || "demo";
}

/** Android WebView receives bytes through a base64 native save call instead of
 *  a blob URL: its download listener only accepts the local HTTP server. */
export function bytesToBase64(bytes: Uint8Array): string {
	let binary = "";
	const chunk = 0x8000;
	for (let offset = 0; offset < bytes.length; offset += chunk) {
		binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(offset, Math.min(bytes.length, offset + chunk))));
	}
	return btoa(binary);
}

/** Save text (or bytes) as a downloaded file. The blob URL is revoked right
 *  after the click — Chromium keeps the download alive past the revoke. */
export function downloadFile(name: string, content: string | Uint8Array<ArrayBuffer>, mime: string): void {
	const android = window as Window & {
		lhAndroidSaveText?: (name: string, text: string, mime: string) => void;
		lhAndroidSaveBytes?: (name: string, base64: string, mime: string) => void;
	};
	if (typeof content === "string" && android.lhAndroidSaveText) { android.lhAndroidSaveText(name, content, mime); return; }
	if (content instanceof Uint8Array && android.lhAndroidSaveBytes) { android.lhAndroidSaveBytes(name, bytesToBase64(content), mime); return; }
	const blob = new Blob([content], { type: mime });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	a.click();
	URL.revokeObjectURL(url);
}
