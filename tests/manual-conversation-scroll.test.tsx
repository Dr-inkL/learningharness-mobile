/** User-controlled transcript: content growth must never attach the
 *  ResizeObserver that auto-follows the bottom. Explicit scrolling uses the
 *  same context (↓ button, navigation, one-shot send/initial jumps). */
import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRoot } from "react-dom/client";
import { parseHTML } from "linkedom";
import { Conversation, ConversationContent, jumpConversationToBottom } from "../components/ai-elements/conversation.tsx";

const dom = parseHTML("<html><body></body></html>");
const style = (element: HTMLElement) => element.style;
Object.assign(globalThis, {
	window: dom.window,
	document: dom.document,
	HTMLElement: dom.window.HTMLElement,
	getComputedStyle: style,
	IS_REACT_ACT_ENVIRONMENT: true,
});
Object.assign(dom.window, { getComputedStyle: style });

let observers = 0;
class FakeResizeObserver {
	constructor() { observers++; }
	observe() {}
	unobserve() {}
	disconnect() {}
}
(globalThis as Record<string, unknown>).ResizeObserver = FakeResizeObserver;
(dom.window as unknown as Record<string, unknown>).ResizeObserver = FakeResizeObserver;

for (const followContent of [false, true]) {
	test(`ConversationContent ${followContent ? "default" : "user-controlled"} ${followContent ? "attaches" : "never attaches"} the growth observer`, async () => {
		observers = 0;
		const host = document.createElement("div");
		document.body.append(host);
		const root = createRoot(host);
		try {
			await act(async () => {
				root.render(
					<Conversation initial="instant">
						<ConversationContent followContent={followContent}>
							<div data-testid="lesson-body">Synthetic lesson</div>
						</ConversationContent>
					</Conversation>,
				);
			});
			assert.equal(observers, followContent ? 1 : 0);
			assert.equal(host.querySelector('[data-testid="lesson-body"]')?.textContent, "Synthetic lesson");
		} finally {
			await act(async () => root.unmount());
			host.remove();
		}
	});
}

test("one-shot jump scrolls directly with instant behavior (no animation/rAF chase)", () => {
	const calls: ScrollToOptions[] = [];
	const fake = { scrollHeight: 2400, scrollTop: 100, scrollTo(options: ScrollToOptions) { calls.push(options); } };
	jumpConversationToBottom(fake as unknown as HTMLElement);
	assert.deepEqual(calls, [{ top: 2400, behavior: "instant" }]);
});
