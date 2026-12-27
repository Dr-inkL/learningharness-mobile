import React, { act, useState } from "react";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { InteractionLayersProvider, useInteractionLayers } from "../components/interaction-layers.tsx";
import { HostDialog } from "../components/host-dialog.tsx";
import { KeysSection } from "../components/settings/keys-section.tsx";
import { installModalDom } from "./modal-dom.ts";

const read = (relative: string) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

test("inline and Add-provider key editors share one row module and the phone wrap markers", async () => {
	const dom = parseHTML("<html><body><div id='root'></div></body></html>");
	const values = {
		React, window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element,
		Event: dom.window.Event, IS_REACT_ACT_ENVIRONMENT: true,
		getSelection: () => ({ anchorNode: null, focusNode: null, anchorOffset: 0, focusOffset: 0 }),
	};
	const saved = new Map(Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
	Object.assign(globalThis, values);
	const restore = installModalDom(dom);
	Object.defineProperty(dom.document, "oninput", { configurable: true, value: null });
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async (input, init) => {
		const path = String(input);
		if (init?.method && init.method !== "GET") return Response.json({ ok: true });
		if (path === "/api/settings") return Response.json({ settings: { version: 1, dictation: { engine: "deepgram" } }, dictationEngine: "deepgram" });
		if (path === "/api/keys") return Response.json({ keys: [], providers: [{ id: "alpha", envVar: "ALPHA_API_KEY", label: "Alpha" }, { id: "beta", envVar: "BETA_API_KEY", label: "Beta" }] });
		if (path.startsWith("/api/custom-provider")) return Response.json({});
		return Response.json({});
	};
	const { createRoot } = await import("react-dom/client");
	const root = createRoot(document.querySelector("#root")!);
	function Settings() {
		useInteractionLayers();
		const [open, setOpen] = useState(true);
		return <HostDialog open={open} onClose={() => { setOpen(false); return "closed"; }} aria-label="Settings"><KeysSection /></HostDialog>;
	}
	const byTest = (id: string) => {
		const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
		assert.ok(element, id);
		return element;
	};
	const click = async (element: HTMLElement) => { await act(async () => element.click()); };
	const editorShape = (row: Element) => ({
		marker: row.hasAttribute("data-key-editor"),
		className: row.getAttribute("class"),
		labelTag: row.firstElementChild?.tagName,
		labelClass: row.firstElementChild?.getAttribute("class"),
		inputClass: row.querySelector("input")?.getAttribute("class"),
		actionsPresent: row.querySelector("[data-key-actions]") !== null,
		actionsClass: row.querySelector("[data-key-actions]")?.getAttribute("class"),
		actions: [...row.querySelectorAll("[data-key-actions] button")].map(button => button.textContent),
	});
	const expected = {
		marker: true,
		className: "flex items-center gap-2 rounded-sm px-1 py-1.5",
		labelTag: "SPAN",
		labelClass: "shrink-0 font-ui text-xs text-foreground",
		inputClass: "h-7 min-w-0 flex-1 rounded-sm border border-border bg-background px-1.5 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-muted-foreground/50",
		actionsPresent: true,
		actionsClass: "flex shrink-0 items-center gap-2",
		actions: ["Save", "Cancel"],
	};
	try {
		await act(async () => root.render(<InteractionLayersProvider><Settings /></InteractionLayersProvider>));
		await act(async () => { await Promise.resolve(); });

		// Entry 1: the inline KeyTableRow editor.
		await click(byTest("key-deepgram_api_key-row"));
		const inlineRow = byTest("key-deepgram_api_key-editor");
		assert.deepEqual(editorShape(inlineRow), expected);
		assert.equal(inlineRow.querySelector("input")?.getAttribute("data-testid"), "key-deepgram_api_key-input");
		assert.ok(inlineRow.querySelector('[data-testid="key-deepgram_api_key-save"]'));
		assert.ok(inlineRow.querySelector('[data-testid="key-deepgram_api_key-cancel"]'));

		// Entry 2: the Add-provider paste row.
		await click(byTest("add-provider"));
		await click(byTest("provider-option-alpha"));
		const addWrapper = byTest("key-alpha-editor");
		const addRow = addWrapper.querySelector("[data-key-editor]");
		assert.ok(addRow, "the Add-provider row renders the shared key editor row");
		assert.deepEqual(editorShape(addRow), expected);
		assert.equal(addRow.querySelector("input")?.getAttribute("data-testid"), "key-alpha-input");
		assert.ok(addRow.querySelector('[data-testid="key-alpha-save"]'));
		assert.ok(addRow.querySelector('[data-testid="key-alpha-cancel"]'));
		assert.equal(addWrapper.querySelector('[data-testid="key-alpha-delete"]'), null, "Add-provider never offers Delete");

		// Minimal seam contract: the phone layout rules still key off the shared markers.
		const css = read("app/globals.css");
		for (const rule of [
			"[data-key-editor] { flex-wrap: wrap; }",
			"[data-key-editor] > span:first-child { flex: 0 1 auto; min-width: 0; max-width: 55%; overflow-wrap: anywhere; }",
			"[data-key-editor] > input { flex: 1 1 8rem; min-width: 7rem; }",
			"[data-key-editor] [data-key-actions] { flex: 1 1 100%; justify-content: flex-end; }",
		]) assert.ok(css.includes(rule), rule);
	} finally {
		await act(async () => root.unmount());
		globalThis.fetch = originalFetch;
		restore();
		for (const [key, descriptor] of saved) {
			if (descriptor) Object.defineProperty(globalThis, key, descriptor);
			else Reflect.deleteProperty(globalThis, key);
		}
	}
});
