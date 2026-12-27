import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import fs from "node:fs";
import { afterEach, describe, it } from "node:test";
import { createRoot, type Root } from "react-dom/client";
import { parseHTML } from "linkedom";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime.js";
import { SidebarProvider, useSidebar } from "../components/sidebar.tsx";
import {
	COMPACT_LAYOUT_QUERY,
	PHONE_FORM_FACTOR_QUERY,
	matchesCompactLayout,
	matchesPhoneFormFactor,
	useCompactLayout,
	usePhoneFormFactor,
} from "../components/phone-form-factor.ts";

const read = (relative: string) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

function sourceFiles(dir: string): string[] {
	return fs.readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true }).flatMap(entry => {
		const relative = `${dir}/${entry.name}`;
		if (entry.isDirectory()) return sourceFiles(relative);
		return /\.(ts|tsx|css)$/.test(entry.name) ? [relative] : [];
	});
}

let root: Root | undefined;
let cleanup: (() => void) | undefined;
afterEach(async () => {
	await act(async () => root?.unmount());
	root = undefined;
	cleanup?.();
	cleanup = undefined;
});

/** Query-aware stand-in for the browser media matcher: evaluates the two
 *  named form-factor queries from a viewport size (the semantics this
 *  module owns), returning false for every other query. */
function matchMediaAt(width: number, height: number) {
	return (query: string) => {
		const matches = query === PHONE_FORM_FACTOR_QUERY ? width <= 480 || height <= 480
			: query === COMPACT_LAYOUT_QUERY ? width <= 767
			: false;
		return { matches, addEventListener() {}, removeEventListener() {} };
	};
}

async function mountFormFactorProbe(width: number, height: number) {
	const dom = parseHTML("<!doctype html><html><head></head><body><div id='root'></div></body></html>");
	Object.defineProperty(dom.window, "matchMedia", { configurable: true, value: matchMediaAt(width, height) });
	const globals = {
		window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement,
		Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true,
	};
	const saved = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
	Object.assign(globalThis, globals);
	cleanup = () => {
		for (const [key, descriptor] of saved) {
			if (descriptor) Object.defineProperty(globalThis, key, descriptor);
			else Reflect.deleteProperty(globalThis, key);
		}
	};
	function Probe() {
		return <span data-testid="form-factors">{`${usePhoneFormFactor()}/${useCompactLayout()}`}</span>;
	}
	root = createRoot(dom.document.querySelector("#root")!);
	await act(async () => root!.render(<Probe />));
	return dom.document.querySelector('[data-testid="form-factors"]')!.textContent;
}

describe("phone form factor module", () => {
	it("pins the two named queries and falls back safely without matchMedia", () => {
		assert.equal(PHONE_FORM_FACTOR_QUERY, "(max-width: 480px), (max-height: 480px)");
		assert.equal(COMPACT_LAYOUT_QUERY, "(max-width: 767px)");
		assert.equal(matchesPhoneFormFactor(query => ({ matches: query === PHONE_FORM_FACTOR_QUERY })), true);
		assert.equal(matchesPhoneFormFactor(() => ({ matches: false })), false);
		assert.equal(matchesPhoneFormFactor(undefined), false);
		assert.equal(matchesCompactLayout(query => ({ matches: query === COMPACT_LAYOUT_QUERY })), true);
		assert.equal(matchesCompactLayout(() => ({ matches: false })), false);
		assert.equal(matchesCompactLayout(undefined), false);
	});

	it("reads the live window matcher when callers do not inject one", () => {
		const saved = Object.getOwnPropertyDescriptor(globalThis, "window");
		Object.defineProperty(globalThis, "window", { configurable: true, value: { matchMedia: matchMediaAt(600, 900) } });
		try {
			assert.equal(matchesCompactLayout(), true);
			assert.equal(matchesPhoneFormFactor(), false);
		} finally {
			if (saved) Object.defineProperty(globalThis, "window", saved);
			else Reflect.deleteProperty(globalThis, "window");
		}
	});

	it("closes the compact sidebar drawer after a session route change", async () => {
		const dom = parseHTML("<!doctype html><html><head></head><body><div id='root'></div></body></html>");
		Object.defineProperty(dom.window, "matchMedia", { configurable: true, value: matchMediaAt(360, 800) });
		const globals = {
			window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement,
			Element: dom.window.Element, Node: dom.window.Node, CustomEvent: dom.window.CustomEvent,
			Event: dom.window.Event, localStorage: { getItem: () => null, setItem() {} },
			IS_REACT_ACT_ENVIRONMENT: true,
		};
		const saved = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
		Object.assign(globalThis, globals);
		try {
			function Probe() {
				const { open, toggle } = useSidebar();
				return <><span data-testid="sidebar-open">{String(open)}</span><button type="button" data-testid="sidebar-toggle" onClick={toggle}>toggle</button></>;
			}
			const tree = (pathname: string) => (
				<PathnameContext.Provider value={pathname}>
					<SidebarProvider><Probe /></SidebarProvider>
				</PathnameContext.Provider>
			);
			root = createRoot(dom.document.querySelector("#root")!);
			await act(async () => root!.render(tree("/chat/a")));
			const state = () => dom.document.querySelector('[data-testid="sidebar-open"]')!.textContent;
			assert.equal(state(), "false", "compact layout starts closed");
			await act(async () => dom.document.querySelector<HTMLButtonElement>('[data-testid="sidebar-toggle"]')!.click());
			assert.equal(state(), "true", "drawer opens over content");
			await act(async () => root!.render(tree("/chat/b")));
			assert.equal(state(), "false", "clicking a session (route change) closes the drawer");
		} finally {
			await act(async () => root?.unmount());
			root = undefined;
			for (const [key, descriptor] of saved) {
				if (descriptor) Object.defineProperty(globalThis, key, descriptor);
				else Reflect.deleteProperty(globalThis, key);
			}
		}
	});

	it("keeps phone (short side) and compact layout (width) as distinct named concepts", async () => {
		async function formFactorsAt(width: number, height: number) {
			const value = await mountFormFactorProbe(width, height);
			await act(async () => root?.unmount());
			root = undefined;
			cleanup?.();
			cleanup = undefined;
			return value;
		}
		assert.equal(await formFactorsAt(360, 800), "true/true", "portrait phone: both");
		assert.equal(await formFactorsAt(800, 360), "true/false", "landscape phone: phone only");
		assert.equal(await formFactorsAt(600, 900), "false/true", "narrow desktop window: compact layout only");
		assert.equal(await formFactorsAt(1280, 800), "false/false", "desktop: neither");
		assert.equal(await formFactorsAt(800, 1280), "false/false", "tablet: neither, keeps keyboard shortcuts");
	});

	it("keeps every phone/compact media query in app/globals.css on these two module queries", () => {
		const css = read("app/globals.css");
		const queries = [...css.matchAll(/@media\s+([^{]+)\{/g)].map(match => (match[1] ?? "").trim());
		assert.ok(queries.includes(COMPACT_LAYOUT_QUERY), "compact layout rules exist in CSS");
		assert.ok(queries.includes(PHONE_FORM_FACTOR_QUERY), "phone-only rules exist in CSS");
		for (const query of queries) {
			if (query.includes("767px")) assert.equal(query, COMPACT_LAYOUT_QUERY, `unexpected compact query: ${query}`);
			if (query.includes("max-width: 480px")) assert.equal(query, PHONE_FORM_FACTOR_QUERY, `unexpected phone query: ${query}`);
		}
	});

	it("keeps the raw form-factor queries out of every other component", () => {
		const offenders = sourceFiles("components")
			.filter(file => file !== "components/phone-form-factor.ts")
			.filter(file => {
				const source = read(file);
				return source.includes(PHONE_FORM_FACTOR_QUERY) || source.includes("max-width: 767px");
			});
		assert.deepEqual(offenders, []);
		const sidebar = read("components/sidebar.tsx");
		assert.ok(sidebar.includes("matchesCompactLayout"));
		assert.ok(!sidebar.includes("max-width: 767px"));
		assert.ok(!sidebar.includes("OVERLAY_VIEWPORT"));
	});
});
