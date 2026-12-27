import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import fs from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createRoot, type Root } from "react-dom/client";
import { parseHTML } from "linkedom";
import { bindingForAction, formatBinding, kbdEventForAction } from "../src/core/keyboard.ts";
import { PHONE_FORM_FACTOR_QUERY, matchesPhoneFormFactor } from "../components/phone-form-factor.ts";
import { KeyboardHint, SUBMIT_KEYBOARD_HINT, hintParts, hintText, keyboardHintLabel } from "../components/ui/hint.tsx";
import { KeyboardShortcuts } from "../components/keyboard-shortcuts.tsx";
import { useEnterSubmits } from "../components/enter-submits.ts";
import { normalizeSettingsSection, settingsSectionsForFormFactor } from "../components/settings/settings-dialog.tsx";
import { SessionFind } from "../components/session-find.tsx";
import { ToolCallCard } from "../components/artifacts/tool-call-card.tsx";
import { installModalDom } from "./modal-dom.ts";

const read = (relative: string) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

let root: Root | undefined;
let cleanup: (() => void) | undefined;
afterEach(async () => { await unmount(); });

async function unmount() {
	await act(async () => root?.unmount());
	root = undefined;
	cleanup?.();
	cleanup = undefined;
}

async function mountPhone(phone: boolean, element: React.ReactNode) {
	const dom = parseHTML("<!doctype html><html><head></head><body><div id='root'></div></body></html>");
	const media = { matches: phone, addEventListener() {}, removeEventListener() {} };
	Object.defineProperty(dom.window, "matchMedia", { configurable: true, value: () => media });
	const restoreModal = installModalDom(dom);
	const proto = dom.window.HTMLElement.prototype as unknown as Record<string, unknown>;
	proto.getBoundingClientRect ??= () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() { return {}; } });
	proto.scrollIntoView ??= () => {};
	const inputProto = dom.window.HTMLInputElement?.prototype as unknown as Record<string, unknown> | undefined;
	if (inputProto) { inputProto.select ??= () => {}; inputProto.focus ??= () => {}; inputProto.blur ??= () => {}; }
	const globals = {
		window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement,
		Element: dom.window.Element, SVGElement: dom.window.SVGElement, Node: dom.window.Node,
		CustomEvent: dom.window.CustomEvent, Event: dom.window.Event, KeyboardEvent: dom.window.KeyboardEvent,
		ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
		IS_REACT_ACT_ENVIRONMENT: true,
	};
	const saved = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
	Object.assign(globalThis, globals);
	cleanup = () => {
		restoreModal();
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
		assert.equal(matchesPhoneFormFactor(query => ({ matches: query === PHONE_FORM_FACTOR_QUERY })), true);
		assert.equal(matchesPhoneFormFactor(() => ({ matches: false })), false);
		assert.equal(matchesPhoneFormFactor(undefined), false);
		assert.equal(keyboardHintLabel("Close Find", "escape", false), "Close Find (Esc)");
		assert.equal(keyboardHintLabel("Close Find", "escape", true), "Close Find");
	});

	it("keeps ordinary tooltip labels while carrying the shortcut in its own hideable suffix", () => {
		const live = formatBinding(bindingForAction("toggle-sidebar"));
		assert.deepEqual(hintParts("Open sidebar", "toggle-sidebar"), { label: "Open sidebar", shortcut: live });
		assert.equal(hintText("Open sidebar", "toggle-sidebar"), `Open sidebar (${live})`);
		assert.deepEqual(hintParts("Close", undefined, "escape"), { label: "Close", shortcut: "Esc" });
		const css = read("app/globals.css");
		const phoneBlockStart = css.indexOf(`@media ${PHONE_FORM_FACTOR_QUERY}`);
		assert.ok(phoneBlockStart >= 0, "shortcut hiding uses the phone form-factor query");
		const phoneBlock = css.slice(phoneBlockStart, css.indexOf("\n}", phoneBlockStart));
		assert.match(phoneBlock, /\[data-lh-shortcut-suffix\],\s*\[data-lh-keyboard-hint\]/);
		assert.match(phoneBlock, /display: none !important;/);
		assert.match(css, /\[data-testid="settings-nav-keyboard"\]/);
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

	it("KeyboardHint carries the inline submit hint on desktop and renders nothing on a phone", async () => {
		await mountPhone(false, <KeyboardHint />);
		assert.equal(document.querySelector("[data-lh-keyboard-hint]")?.textContent, SUBMIT_KEYBOARD_HINT);
		await unmount();

		await mountPhone(true, <KeyboardHint />);
		assert.equal(document.querySelector("[data-lh-keyboard-hint]"), null);
	});

	it("tool-call keyboard hints (aria-keyshortcuts) appear on desktop and vanish on a phone", async () => {
		const part = {
			type: "tool-read",
			state: "output-available",
			toolCallId: "c1",
			input: { path: "notes/calculus.md" },
			output: "Calculus notes\nThe derivative measures force.",
		};
		await mountPhone(false, <ToolCallCard part={part as never} />);
		assert.equal(document.querySelector("summary")?.getAttribute("aria-keyshortcuts"), "ArrowRight");
		assert.equal(document.querySelector("[data-tool-payload]")?.getAttribute("aria-keyshortcuts"), "ArrowLeft ArrowRight");
		await unmount();

		await mountPhone(true, <ToolCallCard part={part as never} />);
		assert.equal(document.querySelector("summary")?.getAttribute("aria-keyshortcuts"), null);
		assert.equal(document.querySelector("[data-tool-payload]")?.getAttribute("aria-keyshortcuts"), null);
	});

	it("SessionFind titles carry shortcut suffixes on desktop and plain labels on a phone", async () => {
		function Probe() {
			const scopeRef = React.useRef<HTMLDivElement | null>(null);
			return <><div ref={scopeRef}>findable transcript</div><SessionFind scopeRef={scopeRef} scrollContextRef={{ current: null }} /></>;
		}
		const titles = async (phone: boolean) => {
			const dom = await mountPhone(phone, <Probe />);
			await act(async () => { dom.window.dispatchEvent(new dom.window.Event(kbdEventForAction("find"))); });
			const titleOf = (label: string) => document.querySelector(`[aria-label="${label}"]`)?.getAttribute("title");
			const result = {
				previous: titleOf("Previous match"),
				next: titleOf("Next match"),
				close: titleOf("Close Find"),
			};
			await unmount();
			return result;
		};

		assert.deepEqual(await titles(false), {
			previous: hintText("Previous match", undefined, "shift+enter"),
			next: hintText("Next match", undefined, "enter"),
			close: hintText("Close Find", undefined, "escape"),
		});
		assert.deepEqual(await titles(true), {
			previous: "Previous match",
			next: "Next match",
			close: "Close Find",
		});
	});

});
