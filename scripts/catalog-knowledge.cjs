// Source-data transport, not a rules engine. Legacy display metadata stays separate.
const VERSION = "1.0.0";
const copy = (value) => (value === undefined ? null : structuredClone(value));
const numeric = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const state = (value) => (value == null ? "unknown" : value === "" ? "known_empty" : "present");
function face(input, source, index) {
    const mtgjson = source === "mtgjson";
    const text = copy(mtgjson ? input.text : input.oracle_text);
    const cost = copy(mtgjson ? input.manaCost : input.mana_cost);
    const typeLine = copy(mtgjson ? input.type : input.type_line);
    return {
        id: mtgjson ? input.side || "a" : String(index),
        name: input.faceName || input.name,
        typeLine,
        text,
        textState: state(text),
        manaCost: cost,
        // Do not reuse the full card's manaValue as a face's value on multiface cards.
        manaValue: numeric(mtgjson ? (input.faceManaValue ?? (input.side ? null : input.manaValue)) : input.cmc),
        types: copy(input.types),
        subtypes: copy(input.subtypes),
        power: copy(input.power),
        toughness: copy(input.toughness),
        producedMana: copy(input.producedMana ?? input.produced_mana)
    };
}
function fromMtgjson(inputs, provenance = null) {
    const byFace = new Map();
    for (const [index, item] of inputs.entries()) {
        const normalized = face(item, "mtgjson", index);
        const previous = byFace.get(normalized.id);
        if (previous && JSON.stringify(previous) !== JSON.stringify(normalized))
            throw new TypeError("Conflicting source records for the same face; refusing ambiguous enrichment");
        byFace.set(normalized.id, normalized);
    }
    const faces = [...byFace.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const layouts = [...new Set(inputs.map((item) => item.layout).filter((x) => typeof x === "string"))];
    const values = [...new Set(inputs.map((item) => numeric(item.manaValue)).filter((x) => x !== null))];
    const textsKnown = faces.every((item) => item.text !== null);
    const text = textsKnown ? faces.map((item) => item.text).join("\n\n") : null;
    const subtypesKnown = inputs.every((item) => Array.isArray(item.subtypes));
    const oracleIds = [...new Set(inputs.map((item) => item.identifiers?.scryfallOracleId).filter(Boolean))];
    return {
        schemaVersion: VERSION,
        oracleId: oracleIds.length === 1 ? oracleIds[0] : null,
        layout: layouts.length === 1 ? layouts[0] : null,
        subtypes: subtypesKnown ? [...new Set(inputs.flatMap((item) => item.subtypes))].sort() : null,
        cardManaValue: values.length === 1 ? values[0] : null,
        manaValueScope: "source-card-value; zone interpretation not implemented",
        text,
        textState: textsKnown && faces.every((item) => item.text === "") ? "known_empty" : state(text),
        manaCost: faces[0]?.manaCost ?? null,
        faces,
        colorIdentity: inputs[0]?.colorIdentity ?? null,
        legalities: Object.assign({}, ...inputs.map((item) => item.legalities ?? {})),
        provenance,
        conflicts: [
            ...(layouts.length > 1 ? ["conflicting-layouts"] : []),
            ...(values.length > 1 ? ["conflicting-card-mana-values"] : [])
        ]
    };
}
function fromOracle(input, provenance) {
    if (typeof input.oracle_id !== "string" || !input.oracle_id) throw new TypeError("Oracle identifier required");
    const faces = (input.card_faces ?? [input]).map((item, index) => face(item, "scryfall", index));
    const text = copy(input.oracle_text);
    return {
        schemaVersion: VERSION,
        oracleId: input.oracle_id,
        layout: copy(input.layout),
        subtypes: null,
        cardManaValue: numeric(input.cmc),
        manaValueScope: "source-card-value; zone interpretation not implemented",
        text,
        textState: state(text),
        manaCost: copy(input.mana_cost),
        faces,
        colorIdentity: copy(input.color_identity),
        legalities: copy(input.legalities),
        provenance,
        conflicts: []
    };
}
module.exports = { VERSION, fromMtgjson, fromOracle };
