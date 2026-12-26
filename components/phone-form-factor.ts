"use client";

import { useSyncExternalStore } from "react";

/**
 * Phone form factor: a short side at or below 480 CSS px, regardless of
 * orientation (width OR height). Tablets and desktop windows keep keyboard
 * shortcuts. Keep this exact query in sync with the phone shortcut CSS in
 * app/globals.css.
 */
export const PHONE_FORM_FACTOR_QUERY = "(max-width: 480px), (max-height: 480px)";

export function matchesPhoneFormFactor(matchMedia?: (query: string) => { matches: boolean }): boolean {
	return typeof matchMedia === "function" && !!matchMedia(PHONE_FORM_FACTOR_QUERY)?.matches;
}

/** Ordinary label keeps its meaning; the parenthesized key hint is desktop-only. */
export function keyboardHintLabel(label: string, shortcut: string, phone: boolean): string {
	return phone ? label : `${label} (${shortcut})`;
}

function subscribe(onChange: () => void): () => void {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
	const media = window.matchMedia(PHONE_FORM_FACTOR_QUERY);
	media.addEventListener?.("change", onChange);
	return () => media.removeEventListener?.("change", onChange);
}

function snapshot(): boolean {
	return typeof window === "undefined" ? false : matchesPhoneFormFactor(window.matchMedia?.bind(window));
}

/** SSR starts false (desktop markup); the client immediately adopts the live
 *  media query. CSS hides the same surfaces before hydration. */
export function usePhoneFormFactor(): boolean {
	return useSyncExternalStore(subscribe, snapshot, () => false);
}
