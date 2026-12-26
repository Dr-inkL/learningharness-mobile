"use client";

import { useEffect } from "react";

/** Built-in Simplified Chinese UI layer for the self-build; community plugins stay off. */
export function ZhCnLanguageLayer() {
	useEffect(() => {
		let dispose: (() => void) | undefined;
		let cancelled = false;
		import("@/lib/zh-cn-language-pack")
			.then(({ activate }) => {
				if (!cancelled) dispose = activate();
			})
			.catch((error) => console.error("[zh-cn-ui] failed to activate", error));
		return () => {
			cancelled = true;
			dispose?.();
		};
	}, []);
	return null;
}
