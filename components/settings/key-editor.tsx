"use client";

import { useCallback, useState, type RefObject } from "react";

export type KeyEditorSave = (value: string) => Promise<string | null>;
export type KeyEditorDelete = () => Promise<string | null>;

/** Row-local draft / busy / error state shared by the inline key-table editor
 *  and the Add-provider paste row. Callers keep this hook mounted where drafts
 *  must survive (KeyTableRow at row level; Add-provider in its cached editor),
 *  so folding or switching engines/providers never loses typing. */
export function useKeyEditor({ onSave, onDelete }: { onSave: KeyEditorSave; onDelete?: KeyEditorDelete }) {
	const [value, setValue] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const save = useCallback(async () => {
		if (!value.trim() || busy) return;
		setBusy(true);
		setError(null);
		try {
			const err = await onSave(value);
			if (err) setError(err);
			else setValue("");
		} finally {
			setBusy(false);
		}
	}, [busy, onSave, value]);

	const remove = useCallback(async () => {
		if (busy || !onDelete) return;
		setBusy(true);
		setError(null);
		try {
			const err = await onDelete();
			if (err) setError(err);
		} finally {
			setBusy(false);
		}
	}, [busy, onDelete]);

	return { value, setValue, error, busy, save, remove };
}

export interface KeyEditorRowProps {
	/** Testid base: input / save / cancel / delete derive from it. */
	testId: string;
	/** Optional testid on the row itself (KeyTableRow uses `${testid}-editor`). */
	rowTestId?: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	onSave: () => void;
	onCancel: () => void;
	/** Present only when this row can delete a stored key. */
	onDelete?: () => void;
	busy?: boolean;
	autoFocus?: boolean;
	inputRef?: RefObject<HTMLInputElement | null>;
}

/** The shared paste-key row: label left, input in the middle, right-aligned
 *  actions, emitting the `data-key-editor` / `data-key-actions` markers the
 *  phone layout rules key off. Both the inline key-table editor and the
 *  Add-provider paste row render this one module. */
export function KeyEditorRow({
	testId,
	rowTestId,
	label,
	value,
	onValueChange,
	onSave,
	onCancel,
	onDelete,
	busy = false,
	autoFocus = false,
	inputRef,
}: KeyEditorRowProps) {
	return (
		<div className="flex items-center gap-2 rounded-sm px-1 py-1.5" data-testid={rowTestId} data-key-editor="">
			<span className="shrink-0 font-ui text-xs text-foreground">{label}</span>
			<input
				ref={inputRef}
				type="text"
				value={value}
				onChange={(e) => onValueChange(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "Enter") onSave();
				}}
				placeholder="Paste key…"
				aria-label={`${label} key`}
				data-testid={`${testId}-input`}
				disabled={busy}
				autoFocus={autoFocus}
				className="h-7 min-w-0 flex-1 rounded-sm border border-border bg-background px-1.5 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-muted-foreground/50"
			/>
			<div data-key-actions="" className="flex shrink-0 items-center gap-2">
				<button
					type="button"
					onClick={onSave}
					disabled={busy || !value.trim()}
					data-testid={`${testId}-save`}
					className="shrink-0 text-xs text-foreground underline-offset-2 hover:underline disabled:text-muted-foreground/40 disabled:no-underline"
				>
					Save
				</button>
				<button
					type="button"
					onClick={onCancel}
					disabled={busy}
					data-testid={`${testId}-cancel`}
					className="shrink-0 text-xs text-muted-foreground/70 underline-offset-2 hover:text-foreground hover:underline"
				>
					Cancel
				</button>
				{onDelete && (
					<button
						type="button"
						onClick={onDelete}
						disabled={busy}
						data-testid={`${testId}-delete`}
						className="shrink-0 text-xs text-muted-foreground/70 underline-offset-2 hover:text-error hover:underline"
					>
						Delete
					</button>
				)}
			</div>
		</div>
	);
}
