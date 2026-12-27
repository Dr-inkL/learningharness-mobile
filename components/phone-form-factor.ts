"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Form factors owned by this module. The CSS layout rules in app/globals.css
 * use the exact same media queries (pinned by tests/phone-form-factor.test.ts).
 *
 * - phone: a short side at or below 480 CSS px, regardless of orientation
 *   (width OR height). Tablets and desktop windows keep keyboard shortcuts
 *   and shortcut hints.
 * - compact layout: a viewport at most 767 CSS px wide, the mirror of
 *   Tailwind's md breakpoint. Touch sizing, the overlay sidebar and the
 *   full-screen settings dialog follow this width; a narrow desktop window
 *   therefore gets compact layout while keeping its keyboard shortcuts.
 *
 * Secondary tiers (430 / 479 / 340 / 900) stay as local width media queries
 * in app/globals.css and are not part of this module's interface.
 */
export const PHONE_FORM_FACTOR_QUERY = "(max-width: 480px), (max-height: 480px)";
export const COMPACT_LAYOUT_QUERY = "(max-width: 767px)";

type MatchMedia = (query: string) => { matches: boolean };

function matches(matchMedia: MatchMedia | undefined, query: string): boolean {
	const matcher = typeof matchMedia === "function"
		? matchMedia
		: typeof window !== "undefined" && typeof window.matchMedia === "function"
			? window.matchMedia.bind(window)
			: undefined;
	return !!matcher?.(query)?.matches;
}

export function matchesPhoneFormFactor(matchMedia?: MatchMedia): boolean {
	return matches(matchMedia, PHONE_FORM_FACTOR_QUERY);
}

export function matchesCompactLayout(matchMedia?: MatchMedia): boolean {
	return matches(matchMedia, COMPACT_LAYOUT_QUERY);
}

function subscribe(query: string, onChange: () => void): () => void {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
	const media = window.matchMedia(query);
	media.addEventListener?.("change", onChange);
	return () => media.removeEventListener?.("change", onChange);
}

function snapshot(query: string): boolean {
	return typeof window === "undefined" ? false : matches(window.matchMedia?.bind(window), query);
}

/** SSR starts false (desktop markup); the client immediately adopts the live
 *  media query. CSS hides the same surfaces before hydration. */
function useMediaQuery(query: string): boolean {
	const subscribeQuery = useCallback((onChange: () => void) => subscribe(query, onChange), [query]);
	const getSnapshot = useCallback(() => snapshot(query), [query]);
	return useSyncExternalStore(subscribeQuery, getSnapshot, () => false);
}

export function usePhoneFormFactor(): boolean {
	return useMediaQuery(PHONE_FORM_FACTOR_QUERY);
}

export function useCompactLayout(): boolean {
	return useMediaQuery(COMPACT_LAYOUT_QUERY);
}
