"use client"

import * as React from "react"
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { bindingForAction, formatBinding, type KeyAction } from "@/src/core"
import { usePhoneFormFactor } from "@/components/phone-form-factor"

/**
 * The tooltip composition for icon and pill controls (tooltip wave, owner
 * 2026-09-25; subtlety round same day). The styled passive tooltip carries
 * the label, with the control's shortcut appended in parentheses when
 * it has one ("Dictate (⌘D)") — the owner call: the em-dash suffix read
 * as too much air.
 *
 * The binding is override-aware: pass `action` for registry shortcuts (a
 * user rebind in Settings → Keyboard changes the suffix live), or
 * `binding` for surface-owned keys with no registry entry ("escape" for a
 * dialog close, "enter" for a form submit).
 *
 * children must be a single element able to take a ref (TooltipTrigger
 * asChild merges onto it — no wrapper DOM, no layout shift).
 */

interface HintProps {
	label: string
	/** Registry action whose LIVE binding is shown (override-aware). */
	action?: KeyAction
	/** Surface-owned binding ("escape", "enter") — keys the registry
	 *  deliberately doesn't dispatch (Esc closes the dialog itself; Enter
	 *  submits the form the button belongs to). */
	binding?: string
	side?: "top" | "bottom" | "left" | "right"
	children: React.ReactElement
}

/** The composition itself, pure — "Dictate" + ⌘D → "Dictate (⌘D)". Exported
 *  for the mechanism pins (tests/tooltip-mechanism.test.tsx). */
function liveShortcut(action?: KeyAction, binding?: string): string {
	return action
		? formatBinding(bindingForAction(action))
		: binding
			? formatBinding(binding)
			: ""
}

export function hintParts(label: string, action?: KeyAction, binding?: string): { label: string; shortcut: string } {
	return { label, shortcut: liveShortcut(action, binding) };
}

export function hintText(label: string, action?: KeyAction, binding?: string): string {
	const { shortcut } = hintParts(label, action, binding);
	return shortcut ? `${label} (${shortcut})` : label
}

/** Plain-title composition ("Close Find" + "escape" → "Close Find (Esc)").
 *  Keyboard hints are desktop tools: a phone drops the shortcut suffix. */
export function keyboardHintLabel(label: string, binding: string, phone: boolean): string {
	return phone ? label : hintText(label, undefined, binding)
}

/** Phone-aware title hint for controls whose native title carries a shortcut. */
export function useKeyboardHintLabel(label: string, binding: string): string {
	const phone = usePhoneFormFactor()
	return keyboardHintLabel(label, binding, phone)
}

/** `aria-keyshortcuts` for controls whose keyboard actions are desktop-only:
 *  omitted on phones. */
export function useKeyboardShortcuts(keys: string | undefined): string | undefined {
	const phone = usePhoneFormFactor()
	return phone ? undefined : keys
}

/** The inline submit hint shared by the question / practice / plugin docks. */
export const SUBMIT_KEYBOARD_HINT = "↵ submits · ⇧↵ newline"

/** Renders the shared inline keyboard hint. The marker is emitted only here:
 *  the phone CSS block hides it before hydration and the phone hook removes it
 *  after hydration. */
export function KeyboardHint({ children, className }: { children?: React.ReactNode; className?: string }) {
	const phone = usePhoneFormFactor()
	if (phone) return null
	return <span data-lh-keyboard-hint="" className={className}>{children ?? SUBMIT_KEYBOARD_HINT}</span>
}

export function Hint({ label, action, binding, side = "top", children }: HintProps) {
	const phone = usePhoneFormFactor()
	const { shortcut } = hintParts(label, action, binding);
	const shownShortcut = phone ? "" : shortcut
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>{children}</TooltipTrigger>
				<TooltipContent side={side}>
					<span>{label}</span>
					{shownShortcut && <span data-lh-shortcut-suffix=""> ({shownShortcut})</span>}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	)
}
