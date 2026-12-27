import React, { createElement } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Toggle } from "../components/settings/controls.tsx";

const read = (relative: string) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

test("phone sidebar reserves a trailing column for the activity stop target", () => {
	const css = read("app/globals.css");
	assert.match(css, /\[data-testid="activity-section"\] \[data-activity-id\] > div > button:first-of-type\s*\{\s*padding-right: 3\.5rem;/);
});

test("theme cards switch to two compact columns on phones and one very narrow column", () => {
	const css = read("app/globals.css");
	assert.match(css, /@media \(max-width: 430px\) \{[\s\S]*?\[data-testid="theme-grid"\]\s*\{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);[\s\S]*?\[data-theme-preview\]\s*\{\s*height: 2\.5rem;[\s\S]*?\[data-theme-head\]\s*\{\s*flex-direction: column; align-items: flex-start; gap: 0\.25rem; padding-right: 0;[\s\S]*?\[data-theme-badge\]\s*\{\s*padding-inline: 0\.25rem; letter-spacing: 0;/);
	assert.match(css, /@media \(max-width: 340px\) \{\s*\[data-testid="theme-grid"\] \{ grid-template-columns: minmax\(0, 1fr\); \}\s*\}/);
	const src = read("components/settings/theme-cards.tsx");
	for (const marker of ['data-testid="theme-grid"', 'data-theme-preview=""', 'data-theme-name=""', 'data-theme-head=""', 'data-theme-badge=""']) {
		assert.ok(src.includes(marker), marker);
	}
});

test("session top bar protects the title and moves plan/coverage/phase to a phone metadata row", () => {
	const css = read("app/globals.css");
	assert.match(css, /@media \(max-width: 430px\) \{[\s\S]*?\[data-session-surface\] \.lh-top-bar \[data-session-meta\]\s*\{\s*order: 3; flex: 1 1 100%; min-width: 0;/);
	assert.match(css, /\[data-session-surface\] \.lh-top-bar \[data-session-meta\]\s*\{[^}]*justify-content: flex-end;/);
	assert.match(css, /\[data-session-surface\] \.lh-top-bar \.lh-session-spacer \{ display: none; \}/);
	assert.match(css, /\[data-session-surface\] \.lh-top-bar \[data-plugin-chrome-title\]\s*\{\s*flex: 1 1 0%; min-width: 0;/);
	const chat = read("components/chat.tsx");
	assert.match(chat, /<div data-session-meta="" className="lh-session-meta flex min-w-0 items-center gap-3">/);
	assert.match(chat, /lh-session-spacer min-w-4 flex-1/);
	assert.match(chat, /<div data-session-meta=""[\s\S]*?<PhaseChip[\s\S]*?<\/div>\s*<PluginSessionTopBarActions/);
});

test("drawing-pad reference is capped by the actual narrow dock width in every shipped copy", () => {
	for (const file of [
		"plugins/drawing-pad/src/styles.css",
		"core-plugins/drawing-pad/styles.css",
		"plugins/drawing-pad/dist/styles.css",
	]) {
		const css = read(file);
		assert.match(css, /\.drawing-pad-reference\s*\{[\s\S]*?width: min\(calc\(42rem - 2px\), calc\(100% - 2rem\)\);/);
		assert.ok(!/width: calc\(42rem - 2px\)/.test(css), `${file} still has the fixed desktop-only width`);
	}
});

test("transcript error uses the sanitized helper and the Chinese pack covers transport failures", () => {
	const chat = read("components/chat.tsx");
	assert.ok(chat.includes("<span>{turnErrorMessage(error)}</span>"));
	assert.ok(!chat.includes("Something went wrong: {error.message}"));
	const pack = read("lib/zh-cn-language-pack.ts");
	assert.ok(pack.includes('"The connection was interrupted. This turn did not finish. Check your network and try again.": "连接中断，本轮未完成。请检查网络后重试。"'));
	assert.ok(pack.includes('"The request timed out. Please try again.": "请求超时，请稍后重试。"'));
	assert.ok(pack.includes('"The request failed. Please try again.": "请求失败，请稍后重试。"'));
	for (const phase of ["extracting", "auditing", "merging", "queued", "waiting"]) {
		assert.ok(pack.includes(`"Extraction — ${phase}":`), phase);
	}
});

test("blanket phone hit-area rules exclude switches and explicitly-sized overlay actions", () => {
	const css = read("app/globals.css");
	for (const unsafe of [/^\s*\.lh-sidebar button\s*\{/m, /^\s*\[data-graph-right-chrome\] button\s*\{/m, /^\s*\.lh-top-bar button\s*\{/m]) {
		assert.doesNotMatch(css, unsafe, `blanket button selector stretches switches/icon overlays: ${unsafe}`);
	}
	assert.match(css, /\.lh-sidebar button:not\(\[role="switch"\]\):not\(\[data-lh-hit="overlay"\]\),[\s\S]*?\[data-graph-right-chrome\] button:not\(\[role="switch"\]\):not\(\[data-lh-hit="overlay"\]\)\s*\{\s*min-width: 48px; min-height: 48px;/);
	assert.match(css, /\.lh-sidebar \[data-lh-hit="overlay"\]\s*\{\s*display: flex; align-items: center; justify-content: center;\s*width: 48px; height: 48px; padding: 0;/);
	const dock = read("components/activity-dock.tsx");
	assert.match(dock, /data-testid="activity-abort"\s+data-lh-hit="overlay"/);
});

test("phone toggle geometry is owned by Toggle's .lh-toggle class", () => {
	const html = renderToStaticMarkup(createElement(Toggle, { checked: false, onChange: () => {}, label: "Fixture toggle" }));
	assert.match(html, /class="[^"]*\blh-toggle\b/);
	assert.ok(html.includes('role="switch"'));
	const css = read("app/globals.css");
	const start = css.indexOf(".lh-toggle {");
	assert.ok(start >= 0, "Toggle phone rules exist");
	const block = css.slice(start, css.indexOf("\n\t}", start) + 3);
	for (const declaration of ["width: 48px;", "height: 48px;", "min-width: 48px;", "min-height: 48px;", "flex: 0 0 48px;"]) {
		assert.ok(block.includes(declaration), declaration);
	}
	const knobStart = css.indexOf(".lh-toggle > span {");
	const knob = css.slice(knobStart, css.indexOf("}", knobStart) + 1);
	assert.ok(knob.includes("left: 9px;") && knob.includes("top: 18px;"));
	assert.ok(!knob.includes("!important"), "unlayered Toggle rules do not need !important");
	assert.ok(!/button\[role="switch"\]/.test(css), "no global role=switch geometry block remains");
});
