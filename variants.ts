// API-conformance variants. Every variant here changes ONLY how app.tsx/chat.tsx call the
// library's public API — the library itself is never touched. The default is A (the control);
// the others exist so different API configurations can be measured quickly against the same
// nine scenarios. See README.md for what each one is asking.

export type VariantId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I";

export const VARIANT_IDS: VariantId[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

export interface VariantFlags {
    // H: delete the imperative scrollToItem effect entirely — no call, no remount, nothing else
    // changed from the control. Isolates whether the imperative call, fired on top of a commit
    // where dataKey and initialScrollIndex are already correct, is what breaks the failing
    // scenarios — as distinct from F's remount, which also changes the live-list vs fresh-mount
    // code path.
    deleteImperativeScroll: boolean;
    // D, E: omit the dataKey prop entirely.
    dropDataKey: boolean;
    // D: omit getItemType entirely.
    dropGetItemType: boolean;
    // I: keep the imperative scrollToItem call only when the list has already rendered real,
    // non-empty content before this jump (the live-list shape H regressed); delete it when the
    // list has never rendered real content before this jump (the fresh-list shape H fixed). See
    // chat.tsx's hasRenderedNonEmptyRef for exactly what this keys on.
    guardedDeleteImperativeScroll: boolean;
    // D: maintainVisibleContentPosition={true} instead of {data: true}.
    mvcpBare: boolean;
    // D: initialScrollIndex is a bare number instead of {index, viewPosition}.
    numericInitialScrollIndex: boolean;
    // F: route an already-mounted jump (centeredId changing on a live list) through a full
    // LegendList remount carrying initialScrollIndex, instead of an imperative scrollToItem call.
    remountOnJump: boolean;
    // C: supply maintainVisibleContentPosition.shouldRestorePosition, pinning the centered
    // target as the sole eligible data-change anchor while one is set.
    shouldRestorePosition: boolean;
    // B: onStartReachedThreshold value.
    startThreshold: number;
}

const BASE: VariantFlags = {
    deleteImperativeScroll: false,
    dropDataKey: false,
    dropGetItemType: false,
    guardedDeleteImperativeScroll: false,
    mvcpBare: false,
    numericInitialScrollIndex: false,
    remountOnJump: false,
    shouldRestorePosition: false,
    startThreshold: 2,
};

export function resolveVariant(id: VariantId): VariantFlags {
    switch (id) {
        case "A":
            return { ...BASE };
        case "B":
            return { ...BASE, startThreshold: 0.5 };
        case "C":
            return { ...BASE, shouldRestorePosition: true };
        case "D":
            return {
                ...BASE,
                dropDataKey: true,
                dropGetItemType: true,
                mvcpBare: true,
                numericInitialScrollIndex: true,
            };
        case "E":
            return { ...BASE, dropDataKey: true };
        case "F":
            return { ...BASE, remountOnJump: true };
        case "G":
            // F was the only single-variable change among A-F that moved any verdict; combined
            // here with C (no effect on its own) to check the two do not interact badly.
            return { ...BASE, remountOnJump: true, shouldRestorePosition: true };
        case "H":
            return { ...BASE, deleteImperativeScroll: true };
        case "I":
            return { ...BASE, guardedDeleteImperativeScroll: true };
        default:
            return { ...BASE };
    }
}

export function variantFromSearch(search: string): VariantId {
    const params = new URLSearchParams(search);
    const raw = params.get("variant");
    return (VARIANT_IDS as string[]).includes(raw ?? "") ? (raw as VariantId) : "A";
}
