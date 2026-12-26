import type { TestContext } from "node:test";

/**
 * Correctness tests of the shared highlighter must not race its wall-clock
 * security budget on a busy CI runner. Freeze the two clocks read by
 * code-highlighting-runtime.ts; deadline tests opt back in by mocking their
 * own advancing clock. `npm run test:highlight-clock` deliberately advances
 * performance.now between every read to catch a test that forgets this.
 */
export function freezeHighlightClock(t: TestContext) {
	t.mock.method(performance, "now", () => 0);
	t.mock.method(Date, "now", () => 0);
}
