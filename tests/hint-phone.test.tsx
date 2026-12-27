import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { createRoot, type Root } from "react-dom/client";
import { parseHTML } from "linkedom";
import { bindingForAction, formatBinding } from "../src/core/keyboard.ts";
import { installModalDom } from "./modal-dom.ts";

// Radix popper decides at module load whether a DOM exists; load the Hint
// module while a bootstrap DOM is installed, like a browser page would.
const bootstrap = parseHTML("<html><body></body></html>");
const bootstrapSaved = new Map(["window", "document"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
Object.assign(globalThis, { window: bootstrap.window, document: bootstrap.document });
const { Hint } = await import("../components/ui/hint.tsx");
for (const [key, descriptor] of bootstrapSaved) {
	if (descriptor) Object.defineProperty(globalThis, key, descriptor);
	else Reflect.deleteProperty(globalThis, key);
}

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
	const restoreModal = installModalDom(dom);
	const proto = dom.window.HTMLElement.prototype as unknown as Record<string, unknown>;
	proto.getBoundingClientRect ??= () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() { return {}; } });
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
}

it("Hint drops its shortcut suffix on a phone while keeping the label", async () => {
	const live = formatBinding(bindingForAction("toggle-sidebar"));
	for (const [phone, expectedSuffix] of [[false, `(${live})`], [true, null]] as const) {
		await mountPhone(phone, <Hint label="Open sidebar" action="toggle-sidebar"><button type="button">Open sidebar</button></Hint>);
		const button = document.querySelector("button")!;
		await act(async () => { button.focus(); });
		const suffix = document.querySelector("[data-lh-shortcut-suffix]");
		assert.equal(suffix?.textContent?.trim() ?? null, expectedSuffix);
		assert.ok(document.body.textContent?.includes("Open sidebar"));
		await act(async () => root?.unmount());
		root = undefined;
		cleanup?.();
		cleanup = undefined;
	}
});
