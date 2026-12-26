import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import fs from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createRoot, type Root } from "react-dom/client";
import { parseHTML } from "linkedom";
import { bindingForAction, formatBinding } from "../src/core/keyboard.ts";
import { PHONE_FORM_FACTOR_QUERY, keyboardHintLabel, matchesPhoneFormFactor } from "../components/phone-form-factor.ts";
import { hintParts, hintText } from "../components/ui/hint.tsx";
import { KeyboardShortcuts } from "../components/keyboard-shortcuts.tsx";
import { useEnterSubmits } from "../components/enter-submits.ts";
import { normalizeSettingsSection, settingsSectionsForFormFactor } from "../components/settings/settings-dialog.tsx";

const read = (relative: string) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

let root: Root | undefined;
let cleanup: (() => void) | undefined;
afterEach(async () => {
	await act(async () => root?.unmount());
	root = undefined;
	cleanup?.();
	cleanup = undefined;
});

async function mountPhone(phone: boolean, element: React.ReactNode) {
	const dom = parseHTML("<!doctype html><html><head></head><body><div id='root'></div></body></html>");
	const media = { matches: phone, addEventListener() {}, removeEventListener() {} };
	Object.defineProperty(dom.window, "matchMedia", { configurable: true, value: () => media });
	const globals = {
		window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement,
		Element: dom.window.Element, Node: dom.window.Node, CustomEvent: dom.window.CustomEvent,
		Event: dom.window.Event, KeyboardEvent: dom.window.KeyboardEvent,
		IS_REACT_ACT_ENVIRONMENT: true,
	};
	const saved = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
	Object.assign(globalThis, globals);
	cleanup = () => {
		for (const [key, descriptor] of saved) {
			if (descriptor) Object.defineProperty(globalThis, key, descriptor);
			else Reflect.deleteProperty(globalThis, key);
		}
	};
	root = createRoot(document.querySelector("#root")!);
	await act(async () => root!.render(element));
	return dom;
}

describe("phone shortcut hiding", () => {
	it("recognises the orientation-independent short-side query and falls back safely without matchMedia", () => {
		assert.equal(PHONE_FORM_FACTOR_QUERY, "(max-width: 480px), (max-height: 480px)");
		assert.equal(matchesPhoneFormFactor(query => ({ matches: query === PHONE_FORM_FACTOR_QUERY })), true);
		assert.equal(matchesPhoneFormFactor(() => ({ matches: false })), false);
		assert.equal(matchesPhoneFormFactor(undefined), false);
		assert.equal(keyboardHintLabel("Close Find", "Esc", false), "Close Find (Esc)");
		assert.equal(keyboardHintLabel("Close Find", "Esc", true), "Close Find");
	});

	it("keeps ordinary tooltip labels while carrying the shortcut in its own hideable suffix", () => {
		const live = formatBinding(bindingForAction("toggle-sidebar"));
		assert.deepEqual(hintParts("Open sidebar", "toggle-sidebar"), { label: "Open sidebar", shortcut: live });
		assert.equal(hintText("Open sidebar", "toggle-sidebar"), `Open sidebar (${live})`);
		assert.deepEqual(hintParts("Close", undefined, "escape"), { label: "Close", shortcut: "Esc" });
		const css = read("app/globals.css");
		assert.match(css, /@media \(max-width: 480px\), \(max-height: 480px\) \{[\s\S]*?\[data-lh-shortcut-suffix\],\s*\[data-lh-keyboard-hint\][\s\S]*?display: none !important;/);
		assert.match(css, /\[data-testid="settings-nav-keyboard"\]/);
		const hint = read("components/ui/hint.tsx");
		assert.ok(hint.includes("data-lh-shortcut-suffix"));
		assert.ok(hint.includes("<span>{label}</span>"));
	});

	it("settings drops the Keyboard tab on phones and normalises a keyboard deep link", () => {
		assert.ok(settingsSectionsForFormFactor(false).some(section => section.id === "keyboard"));
		assert.ok(!settingsSectionsForFormFactor(true).some(section => section.id === "keyboard"));
		assert.equal(normalizeSettingsSection("keyboard", true), "keys");
		assert.equal(normalizeSettingsSection("keyboard", false), "keyboard");
		const css = read("app/globals.css");
		assert.match(css, /\[data-testid="settings-nav-keyboard"\],\s*\[data-lh-shortcut-suffix\],\s*\[data-lh-keyboard-hint\]\s*\{\s*display: none !important;/);
	});

	it("phone mounts no global shortcut dispatcher or cheat sheet", async () => {
		const dom = await mountPhone(true, <KeyboardShortcuts />);
		assert.equal(document.querySelector('[data-testid="cheat-sheet"]'), null);
		let aborts = 0;
		const abort = () => { aborts++; };
		dom.window.addEventListener("lh:kbd-abort-turn", abort);
		try {
			for (const [key, code, extra] of [["?", "Slash", {}], ["Escape", "Escape", {}], ["b", "KeyB", { ctrlKey: true }]] as const) {
				const event = new dom.window.Event("keydown", { bubbles: true, cancelable: true });
				Object.assign(event, { key, code, ...extra });
				await act(async () => { dom.window.dispatchEvent(event); });
			}
			assert.equal(document.querySelector('[data-testid="cheat-sheet"]'), null);
			assert.equal(aborts, 0);
		} finally { dom.window.removeEventListener("lh:kbd-abort-turn", abort); }
	});

	it("phone keeps focused-field Enter local and does not install the global Enter-submit fallback", async () => {
		let submits = 0;
		function Probe() { useEnterSubmits(() => { submits++; }); return <div data-testid="probe" />; }
		const dom = await mountPhone(true, <Probe />);
		const event = new dom.window.Event("keydown", { bubbles: true, cancelable: true });
		Object.assign(event, { key: "Enter", code: "Enter", target: document.body });
		await act(async () => { document.body.dispatchEvent(event); });
		assert.equal(submits, 0);
		assert.equal(event.defaultPrevented, false);
	});

	it("keeps desktop shortcut source paths intact while marking phone-only hidden hints and control-only title", () => {
		const dictation = read("components/dictation.tsx");
		assert.ok(dictation.includes('<Hint label="Stop dictation" binding="escape" side="top">'));
		for (const file of ["components/plugin-question-dock.tsx", "components/practice-dock.tsx", "components/question-dock.tsx"]) {
			assert.ok(read(file).includes('data-lh-keyboard-hint=""'), file);
		}
		const dock = read("components/question-dock.tsx");
		assert.match(dock, /const phone = usePhoneFormFactor\(\);/);
		assert.match(dock, /phone\s*\? "The probability your selected answer is correct — 50% is a coin flip\."\s*: "The probability your selected answer is correct — 50% is a coin flip\. Adjust with ←\/→\."/);
		const shortcuts = read("components/keyboard-shortcuts.tsx");
		assert.match(shortcuts, /export function KeyboardShortcuts\(\) \{\s*const phone = usePhoneFormFactor\(\);\s*return phone \? null : <DesktopKeyboardShortcuts \/>;/);
		assert.ok(read("components/session-find.tsx").includes('keyboardHintLabel("Close Find", "Esc", phone)'));
		const chat = read("components/chat.tsx");
		assert.match(chat, /phone \? "Ask anything for the next one\." : "Ask anything, or press Enter for the next one\."/);
		assert.ok(read("components/citation-comment-editor.tsx").includes('aria-description={phone ? undefined :'));
		assert.ok(read("components/artifacts/tool-call-card.tsx").includes('aria-keyshortcuts={phone ? undefined :'));
	});
});
