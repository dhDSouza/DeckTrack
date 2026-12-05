import { createHash } from "node:crypto";
import type { CardMetadata } from "../../entities/Cards";
import { CONTRACT_VERSION } from "./contracts";
import type { CardInput, DeckInput, Json } from "./contracts";

type RawCard = { id: string; externalId: string | null; name: string; metadata: CardMetadata };
export interface DeckSource {
    format: string;
    entries: { card: RawCard; quantity: number; isCommander: boolean }[];
    declaredArchetype?: string | null;
    declaredObjective?: string | null;
}
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const set = (values: string[] | undefined): string[] | null =>
    values === undefined ? null : [...new Set(values)].sort(compare);
const numeric = (value: number | null | undefined): number | null => {
    if (value == null) return null;
    if (!Number.isFinite(value) || value < 0) throw new TypeError("Invalid mana value");
    return value;
};
function cardInput(card: RawCard): CardInput {
    if (!card.id.trim() || !card.name.trim()) throw new TypeError("Missing card identity");
    const m = card.metadata;
    // Legacy import defaults empty text/cost to ''. It cannot attest known-empty Oracle data.
    const text = m.text || null;
    const faces = (m.faces ?? [])
        .map((face) => ({
            id: face.side,
            name: face.name,
            typeLine: face.type || null,
            text: face.text || null,
            manaCost: face.manaCost || null,
            manaValue: numeric(face.manaValue)
        }))
        .sort((a, b) => compare(a.id, b.id));
    if (faces.some((face) => !face.id.trim()) || new Set(faces.map((face) => face.id)).size !== faces.length) {
        throw new TypeError("Ambiguous face identity");
    }
    const mapped: Omit<CardInput, "completeness"> = {
        id: card.externalId?.startsWith("oracle:") ? card.externalId : `catalog:${card.id}`,
        catalogId: card.id,
        name: card.name,
        layout: null,
        faces,
        types: set(m.types),
        subtypes: null,
        manaCost: m.manaCost || null,
        manaValue: numeric(m.manaValue),
        colorIdentity: set(m.colorIdentity),
        legalities: m.legalities ? { ...m.legalities } : null,
        text
    };
    const completeness: CardInput["completeness"] = {};
    for (const [key, value] of Object.entries(mapped)) {
        completeness[key] =
            value === null || (key === "faces" && faces.length === 0)
                ? "unknown"
                : Array.isArray(value) && value.length === 0
                  ? "known_empty"
                  : "present";
    }
    return { ...mapped, completeness };
}

/** Public boundary normalization only; never parses abilities or calculates ratings. */
export function normalizeDeck(source: DeckSource): DeckInput {
    if (!source.format.trim()) throw new TypeError("Missing format");
    const ids = new Set<string>();
    const catalogIds = new Set<string>();
    const entries = source.entries
        .map((entry) => {
            if (
                !Number.isSafeInteger(entry.quantity) ||
                entry.quantity <= 0 ||
                typeof entry.isCommander !== "boolean"
            ) {
                throw new TypeError("Invalid deck entry");
            }
            const card = cardInput(entry.card);
            // Reject duplicates instead of silently choosing between conflicting snapshots/roles.
            if (ids.has(card.id) || catalogIds.has(card.catalogId)) throw new TypeError("Duplicate card identity");
            ids.add(card.id);
            catalogIds.add(card.catalogId);
            return { card, quantity: entry.quantity, commander: entry.isCommander };
        })
        .sort((a, b) => compare(a.card.id, b.card.id));
    return {
        contractVersion: CONTRACT_VERSION,
        format: source.format.trim().toLowerCase(),
        entries,
        declaredArchetype: source.declaredArchetype?.trim() || null,
        declaredObjective: source.declaredObjective?.trim() || null
    };
}

/** Sorted object keys, preserved ordered arrays; rejects lossy/non-JSON values. */
export function canonicalJson(value: unknown): string {
    const ancestors = new Set<object>();
    function visit(item: unknown): Json {
        if (item === null || typeof item === "string" || typeof item === "boolean") return item;
        if (typeof item === "number" && Number.isFinite(item)) return item;
        if (typeof item !== "object" || item === null || ancestors.has(item))
            throw new TypeError("Expected acyclic JSON");
        if (
            !Array.isArray(item) &&
            Object.getPrototypeOf(item) !== Object.prototype &&
            Object.getPrototypeOf(item) !== null
        ) {
            throw new TypeError("Expected plain JSON object");
        }
        if (Object.getOwnPropertySymbols(item).length) throw new TypeError("Symbol keys are not JSON");
        ancestors.add(item);
        let result: Json;
        if (Array.isArray(item)) {
            result = Array.from(item, visit);
        } else {
            result = Object.fromEntries(
                Object.keys(item)
                    .sort(compare)
                    .map((key) => [key, visit((item as Record<string, unknown>)[key])])
            );
        }
        ancestors.delete(item);
        return result;
    }
    return JSON.stringify(visit(value));
}

/** Node-only adapter utility; the future core does not import node:crypto. */
export function sha256Json(value: unknown): string {
    return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}

/** Authorization port for future integration; no live database, images, routes or core attached. */
export interface DeckReadPort {
    require(userId: string, deckId: string): Promise<{ format: string }>;
    readEntries(deckId: string): Promise<DeckSource["entries"]>;
}
export async function loadDeckInput(port: DeckReadPort, userId: string, deckId: string): Promise<DeckInput> {
    const deck = await port.require(userId, deckId);
    return normalizeDeck({ format: deck.format, entries: await port.readEntries(deckId) });
}
