const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { normalizeDeck, canonicalJson, sha256Json, loadDeckInput } = require("../dist/services/dtrs/adapter");

const entry = (id, metadata = {}) => ({
    card: { id, externalId: `oracle:${id}`, name: `Fixture ${id}`, metadata },
    quantity: 1,
    isCommander: false
});
const source = () => ({
    format: " Commander ",
    entries: [
        entry("b"),
        entry("a", {
            manaValue: 0,
            colorIdentity: ["U", "W", "U"],
            types: ["Artifact", "Creature"],
            legalities: { standard: "not_legal", commander: "legal" },
            faces: [
                { side: "b", name: "Back", text: "Fixture text", type: "Creature", manaCost: "{U}", manaValue: 1 },
                { side: "a", name: "Front", text: "", type: "Land", manaCost: "", manaValue: 0 }
            ]
        })
    ]
});

test("DTRS adapter canonicalizes entry, face, set and object order without mutating input", () => {
    const input = source();
    const original = structuredClone(input);
    const normalized = normalizeDeck(input);
    const permuted = structuredClone(input);
    permuted.entries.reverse();
    const m = permuted.entries[0].card.metadata;
    m.faces.reverse();
    m.colorIdentity.reverse();
    m.types.reverse();
    m.legalities = { commander: "legal", standard: "not_legal" };
    assert.deepEqual(normalizeDeck(permuted), normalized);
    assert.equal(canonicalJson(normalizeDeck(permuted)), canonicalJson(normalized));
    assert.equal(sha256Json(normalizeDeck(permuted)), sha256Json(normalized));
    assert.deepEqual(input, original);
    assert.deepEqual(normalizeDeck(input), normalized);
    assert.deepEqual(JSON.parse(canonicalJson(normalized)), normalized);
});

test("DTRS preserves unknowns, zero, quantities, commander status and catalog identity", () => {
    const input = source();
    input.entries[1].quantity = 4;
    input.entries[1].isCommander = true;
    const deck = normalizeDeck(input);
    const a = deck.entries[0];
    assert.equal(a.card.manaValue, 0);
    assert.equal(a.card.text, null);
    assert.equal(a.card.completeness.text, "unknown");
    assert.equal(a.card.faces[0].text, null);
    assert.equal(a.card.layout, null);
    assert.equal(a.card.subtypes, null);
    assert.equal(a.quantity, 4);
    assert.equal(a.commander, true);
    assert.equal(a.card.catalogId, "a");
    assert.equal(deck.entries[1].card.manaValue, null);
    assert.equal(Object.hasOwn(deck, "powerLevel"), false);
    input.entries[0].card.externalId = "mtgjson:fixture";
    assert.equal(normalizeDeck(input).entries[0].card.id, "catalog:b");
    const emptyIdentity = normalizeDeck({ format: "free", entries: [entry("x", { colorIdentity: [] })] });
    assert.equal(emptyIdentity.entries[0].card.completeness.colorIdentity, "known_empty");
    assert.equal(normalizeDeck({ format: "commander", entries: [] }).entries.length, 0);
});

test("DTRS boundary rejects unsafe quantities, duplicate identities, invalid mana and ambiguous faces", () => {
    for (const quantity of [0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => normalizeDeck({ format: "commander", entries: [{ ...entry("a"), quantity }] }));
    }
    for (const manaValue of [-1, NaN, Infinity]) {
        assert.throws(() => normalizeDeck({ format: "commander", entries: [entry("a", { manaValue })] }));
    }
    assert.throws(() => normalizeDeck({ format: "commander", entries: [entry("a"), entry("a")] }));
    const collision = entry("b");
    collision.card.externalId = "oracle:a";
    assert.throws(() => normalizeDeck({ format: "commander", entries: [entry("a"), collision] }));
    const input = source();
    input.entries[1].card.metadata.faces[1].side = "b";
    assert.throws(() => normalizeDeck(input));
});

test("DTRS JSON rejects lossy values and hashes canonical UTF-8 with SHA-256", () => {
    const cyclic = {};
    cyclic.self = cyclic;
    for (const value of [undefined, NaN, Infinity, 1n, () => {}, new Date(), cyclic, { x: undefined }, Array(1)]) {
        assert.throws(() => canonicalJson(value));
    }
    assert.equal(canonicalJson({ z: 1, a: "ação" }), '{"a":"ação","z":1}');
    assert.equal(sha256Json({ z: 1, a: "ação" }), createHash("sha256").update('{"a":"ação","z":1}').digest("hex"));
    const request = {
        deck: normalizeDeck(source()),
        options: { seed: 1, configVersion: "fixture", simulationBudget: 0 },
        knowledge: { version: "fixture" },
        algorithmVersion: "fixture"
    };
    for (const key of ["options", "knowledge", "algorithmVersion"]) {
        const changed = structuredClone(request);
        changed[key] = key === "algorithmVersion" ? "changed" : { ...changed[key], version: "changed" };
        assert.notEqual(sha256Json(changed), sha256Json(request));
    }
});

test("DTRS read port checks ownership before reading and propagates denial", async () => {
    const calls = [];
    const port = {
        async require(userId, deckId) {
            calls.push([userId, deckId]);
            return { format: "commander" };
        },
        async readEntries(deckId) {
            calls.push(deckId);
            return source().entries;
        }
    };
    assert.deepEqual(await loadDeckInput(port, "owner", "deck"), normalizeDeck(source()));
    assert.deepEqual(calls, [["owner", "deck"], "deck"]);
    const denial = new Error("404");
    await assert.rejects(
        loadDeckInput(
            {
                async require() {
                    throw denial;
                },
                async readEntries() {
                    assert.fail("Must not read another user's deck");
                }
            },
            "other",
            "deck"
        ),
        (error) => error === denial
    );
});
