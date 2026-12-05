import type { CardMetadata } from "./entities/Cards";

/** Keep useful stored metadata when an older/incomplete catalog omits it. */
export function mergeCatalogMetadata(previous: CardMetadata, incoming: CardMetadata): CardMetadata {
    const result = structuredClone(previous) as Record<string, unknown>;
    for (const [key, value] of Object.entries(incoming)) {
        const missing =
            value == null ||
            value === "" ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).length === 0);
        if (missing && result[key] !== undefined) continue;
        if (key === "knowledge" && value && typeof value === "object") {
            const old = previous.knowledge;
            if (
                old?.provenance?.source &&
                (value as NonNullable<CardMetadata["knowledge"]>).provenance?.source &&
                old.provenance.source !== (value as NonNullable<CardMetadata["knowledge"]>).provenance!.source
            ) {
                // Explicit source precedence: retain the established source until a cross-source review.
                const retained = structuredClone(old);
                retained.conflicts = [
                    ...new Set([
                        ...retained.conflicts,
                        `cross-source-review-required:${old.provenance.source}->${(value as NonNullable<CardMetadata["knowledge"]>).provenance!.source}`
                    ])
                ].sort();
                result[key] = retained;
                continue;
            }
            const next = structuredClone(value) as Record<string, unknown>;
            const origins = { ...old?.fieldProvenance } as Record<string, unknown>;
            for (const [field, data] of Object.entries(next)) {
                if (field === "provenance" || field === "fieldProvenance") continue;
                origins[field] =
                    data == null && old
                        ? (old.fieldProvenance?.[field] ?? old.provenance)
                        : (value as NonNullable<CardMetadata["knowledge"]>).provenance;
            }
            if (old) {
                for (const [field, data] of Object.entries(old))
                    if (next[field] == null) next[field] = structuredClone(data);
                next.faces = (value as NonNullable<CardMetadata["knowledge"]>).faces.map((face) => {
                    const existing = old.faces.find((item) => item.id === face.id);
                    if (!existing) return face;
                    const mergedFace = Object.fromEntries(
                        Object.entries(face).map(([field, data]) => {
                            const key = `faces.${face.id}.${field}`;
                            origins[key] =
                                data == null
                                    ? (old.fieldProvenance?.[key] ?? old.provenance)
                                    : (value as NonNullable<CardMetadata["knowledge"]>).provenance;
                            return [field, data == null ? (existing[field as keyof typeof existing] ?? null) : data];
                        })
                    );
                    if (face.text === null && existing.text !== null) {
                        mergedFace.textState = existing.textState;
                        origins[`faces.${face.id}.textState`] =
                            old.fieldProvenance?.[`faces.${face.id}.textState`] ?? old.provenance;
                    }
                    return mergedFace;
                });
                const receivedIds = new Set(
                    (value as NonNullable<CardMetadata["knowledge"]>).faces.map((face) => face.id)
                );
                for (const face of old.faces)
                    if (!receivedIds.has(face.id)) {
                        (next.faces as unknown[]).push(structuredClone(face));
                        origins[`faces.${face.id}`] = old.fieldProvenance?.[`faces.${face.id}`] ?? old.provenance;
                    }
                if (old.faces.some((face) => !receivedIds.has(face.id))) {
                    next.conflicts = [
                        ...new Set([...(next.conflicts as string[]), "retained-face-missing-in-incoming-source"])
                    ].sort();
                    origins.faces = old.provenance;
                }
                if ((value as NonNullable<CardMetadata["knowledge"]>).text === null && old.text !== null) {
                    next.textState = old.textState;
                    origins.textState = old.fieldProvenance?.textState ?? old.provenance;
                }
            }
            next.fieldProvenance = origins;
            result[key] = next;
        } else if (key === "legalities") result[key] = { ...previous.legalities, ...(value as object) };
        else result[key] = structuredClone(value);
    }
    return result as CardMetadata;
}
