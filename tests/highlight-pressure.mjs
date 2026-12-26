// Deterministic stand-in for repeated GC/CPU pauses during syntax highlighting.
// Correctness tests freeze the highlighter's wall clock; deadline tests
// install their own clock. A test that forgets to do either will observe a
// 60s jump between every pair of clock reads (budget start and scanner check).
const realNow = performance.now.bind(performance);
let calls = 0;
Object.defineProperty(performance, "now", {
	configurable: true,
	writable: true,
	value: () => realNow() + calls++ * 60_000,
});
