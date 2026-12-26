import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("display math keeps horizontal swipe and reserves vertical ink/scrollbar room", () => {
	const start = css.indexOf(".katex-display {");
	assert.notEqual(start, -1);
	const rule = css.slice(start, css.indexOf("}", start) + 1);
	assert.match(rule, /overflow-x: auto;/);
	assert.match(rule, /overflow-y: hidden;/);
	assert.match(rule, /padding-block: 0\.5em;/);
	assert.match(rule, /margin-block: -0\.25em;/);
	assert.doesNotMatch(rule, /font-size|transform|zoom/, "no shrink-to-fit: the formula keeps its designed size");
});

test("settings options keep their original typography (the 14px override was reverted)", () => {
	assert.doesNotMatch(css, /:has\(\.lh-settings-dialog\) :is\(\.text-xs/);
	assert.doesNotMatch(css, /\.lh-settings-dialog :is\(\.text-xs/);
	const controls = fs.readFileSync(new URL("../components/settings/controls.tsx", import.meta.url), "utf8");
	assert.match(controls, /<span className="block font-prose text-\(length:--lh-prose-size\)">\{label\}<\/span>/);
	assert.match(controls, /lh-settings-trigger flex h-7 items-center gap-1 rounded-sm border border-border bg-background px-1\.5 font-ui text-xs/);
});

test("phone session metadata (plan, coverage, phase) is right aligned at 80% of the 48px row height", () => {
	const block = css.match(/@media \(max-width: 430px\) \{([\s\S]*?)\n\}/g)?.find(part => part.includes("[data-session-meta]"));
	assert.ok(block);
	assert.match(block, /\[data-session-meta\]\s*\{[^}]*justify-content: flex-end;/);
	assert.doesNotMatch(block, /\[data-session-meta\]\s*\{[^}]*justify-content: flex-start;/);
	assert.match(block, /\[data-session-meta\]\s*\{[^}]*height: 2\.4rem; min-height: 2\.4rem;/);
	assert.match(block, /\[data-session-meta\] button:not\(\[role="switch"\]\):not\(\[data-lh-hit="overlay"\]\)\s*\{\s*min-width: 2\.4rem; min-height: 2\.4rem; height: 2\.4rem;/);
});

test("phone provider key editor wraps to label+input then right-aligned actions", () => {
	const phone = css.match(/@media \(max-width: 767px\) \{([\s\S]*?)\n\}/g)?.find(part => part.includes("[data-key-editor]"));
	assert.ok(phone);
	assert.match(phone, /\[data-key-editor\]\s*\{\s*flex-wrap: wrap;/);
	assert.match(phone, /\[data-key-editor\] > input\s*\{\s*flex: 1 1 8rem; min-width: 7rem;/);
	assert.match(phone, /\[data-key-editor\] \[data-key-actions\]\s*\{\s*flex: 1 1 100%; justify-content: flex-end;/);
	const keys = fs.readFileSync(new URL("../components/settings/keys-section.tsx", import.meta.url), "utf8");
	assert.match(keys, /data-testid=\{`\$\{testid\}-editor`\} data-key-editor=""/);
	assert.match(keys, /<div data-key-actions="" className="flex shrink-0 items-center gap-2">[\s\S]*?data-testid=\{`\$\{testid\}-save`\}[\s\S]*?data-testid=\{`\$\{testid\}-cancel`\}[\s\S]*?data-testid=\{`\$\{testid\}-delete`\}[\s\S]*?<\/div>/);
});
