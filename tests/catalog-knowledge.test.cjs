const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildCards } = require("../scripts/catalog-data.cjs");
const { fromMtgjson, fromOracle } = require("../scripts/catalog-knowledge.cjs");
const { mergeCatalogMetadata } = require("../dist/catalogMetadata");
const { metadataSchema } = require("../dist/catalog");
const { normalizeDeck, canonicalJson } = require("../dist/services/dtrs/adapter");
const id = "00000000-0000-4000-8000-000000000001";
const provenance = {
    source: "synthetic",
    url: "urn:synthetic",
    version: "1",
    sha256: "a".repeat(64),
    parserVersion: "1.0.0",
    effectiveDate: "2026-12-05"
};
function faces() {
    return [
        {
            name: "Synthetic front // back",
            faceName: "Synthetic front",
            side: "a",
            layout: "split",
            types: ["Instant"],
            type: "Instant",
            subtypes: [],
            text: "",
            manaCost: "{U}",
            manaValue: 7,
            faceManaValue: 2,
            identifiers: { scryfallOracleId: id }
        },
        {
            name: "Synthetic front // back",
            faceName: "Synthetic back",
            side: "b",
            layout: "split",
            types: ["Sorcery"],
            type: "Sorcery",
            subtypes: [],
            manaValue: 7,
            faceManaValue: 5,
            identifiers: { scryfallOracleId: id }
        }
    ];
}
test("catalog enrichment is additive and preserves source card vs face mana, layout, subtypes, Oracle identity and provenance", () => {
    const cards = buildCards({ fixture: faces() }, provenance);
    const card = cards[0];
    assert.equal(card.externalId, `oracle:${id}`);
    assert.equal(card.metadata.manaValue, 7);
    const k = metadataSchema.parse(card.metadata).knowledge;
    assert.equal(k.layout, "split");
    assert.deepEqual(k.subtypes, []);
    assert.equal(k.cardManaValue, 7);
    assert.deepEqual(
        k.faces.map((f) => f.manaValue),
        [2, 5]
    );
    assert.equal(k.faces[0].textState, "known_empty");
    assert.equal(k.faces[1].textState, "unknown");
    assert.equal(k.faces[1].text, null);
    assert.equal(k.textState, "unknown");
    assert.deepEqual(k.provenance, provenance);
    const before = structuredClone(cards);
    const dto = normalizeDeck({
        format: "commander",
        entries: [{ card: { ...card, id: "existing-uuid" }, quantity: 1, isCommander: false }]
    });
    assert.equal(dto.entries[0].card.layout, "split");
    assert.equal(dto.entries[0].card.catalogId, "existing-uuid");
    assert.equal(dto.entries[0].card.faces[0].text, "");
    assert.equal(dto.entries[0].card.faces[1].text, null);
    assert.deepEqual(cards, before);
});
test("missing face mana is unknown, conflicting source card values are not guessed, and inputs are not mutated", () => {
    const input = faces();
    delete input[1].faceManaValue;
    input[1].manaValue = 9;
    const original = structuredClone(input);
    const k = fromMtgjson(input, provenance);
    assert.equal(k.faces[1].manaValue, null);
    assert.equal(k.cardManaValue, null);
    assert.ok(k.conflicts.includes("conflicting-card-mana-values"));
    assert.deepEqual(input, original);
    const oracle = fromOracle(
        {
            oracle_id: id,
            name: "Synthetic",
            layout: "normal",
            oracle_text: "",
            cmc: 0,
            type_line: "Artifact",
            legalities: { commander: "legal" }
        },
        provenance
    );
    assert.equal(oracle.textState, "known_empty");
    assert.equal(oracle.cardManaValue, 0);
    assert.equal(fromOracle({ oracle_id: id, name: "Synthetic" }, provenance).textState, "unknown");
});
test("non-destructive metadata merge preserves known legacy and enriched fields, accepts known-empty updates and is idempotent", () => {
    const old = {
        text: "existing text",
        manaValue: 4,
        types: ["Artifact"],
        legalities: { commander: "legal" },
        customSource: { keep: true },
        knowledge: fromMtgjson(faces(), provenance)
    };
    old.knowledge.layout = "split";
    old.knowledge.faces[1].text = "existing back text";
    old.knowledge.faces[1].textState = "present";
    const next = {
        text: "",
        manaValue: null,
        types: [],
        legalities: { standard: "not_legal" },
        knowledge: fromMtgjson(faces(), { ...provenance, version: "2" })
    };
    next.knowledge.layout = null;
    const original = structuredClone(old);
    const merged = mergeCatalogMetadata(old, next);
    assert.equal(merged.text, "existing text");
    assert.equal(merged.manaValue, 4);
    assert.deepEqual(merged.types, ["Artifact"]);
    assert.deepEqual(merged.legalities, { commander: "legal", standard: "not_legal" });
    assert.deepEqual(merged.customSource, { keep: true });
    assert.equal(merged.knowledge.layout, "split");
    assert.equal(merged.knowledge.faces[1].text, "existing back text");
    assert.equal(merged.knowledge.faces[0].text, "");
    assert.deepEqual(merged.knowledge.fieldProvenance.layout, provenance);
    assert.deepEqual(mergeCatalogMetadata(merged, next), merged);
    assert.deepEqual(old, original);
});
test("public JSON boundary rejects executable/lossy objects without invoking getters", () => {
    let reads = 0;
    const getter = {
        get x() {
            reads++;
            return 1;
        }
    };
    const hidden = Object.defineProperty({}, "x", { value: 1 });
    const extra = [];
    extra.foo = 1;
    for (const input of [
        getter,
        hidden,
        extra,
        {
            toJSON() {
                reads++;
                return 1;
            }
        },
        new Map(),
        new Set(),
        { [Symbol()]: 1 }
    ])
        assert.throws(() => canonicalJson(input), TypeError);
    assert.equal(reads, 0);
    assert.equal(canonicalJson({ b: -0, a: "ação" }), '{"a":"ação","b":0}');
});
test("cross-source enrichment requires review and absent incoming faces never erase stored faces", () => {
    const old = { knowledge: fromMtgjson(faces(), provenance) };
    const other = { knowledge: fromMtgjson(faces(), { ...provenance, source: "scryfall" }) };
    other.knowledge.cardManaValue = 99;
    const blocked = mergeCatalogMetadata(old, other);
    assert.equal(blocked.knowledge.cardManaValue, 7);
    assert.equal(blocked.knowledge.provenance.source, "synthetic");
    assert.ok(blocked.knowledge.conflicts.some((message) => message.startsWith("cross-source-review-required:")));
    const incomplete = { knowledge: fromMtgjson([faces()[0]], provenance) };
    assert.equal(mergeCatalogMetadata(old, incomplete).knowledge.faces.length, 2);
    assert.equal(fromMtgjson([faces()[0], faces()[0]], provenance).faces.length, 1);
    assert.throws(
        () => fromMtgjson([faces()[0], { ...faces()[0], text: "conflicting" }], provenance),
        /Conflicting source/
    );
});
