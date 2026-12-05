import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

import { AppDataSource } from "./config/dataSource";

import { Card } from "./entities/Cards";
import { In } from "typeorm";
import { mergeCatalogMetadata } from "./catalogMetadata";
import { createHash } from "node:crypto";

const strings = z.array(z.string());
const nullableString = z.string().nullable();
const textState = z.enum(["present", "known_empty", "unknown"]);
const provenanceSchema = z.object({
    source: z.string(),
    url: z.string(),
    version: z.string(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    parserVersion: z.string(),
    effectiveDate: nullableString
});
export const knowledgeMetadataSchema = z.object({
    schemaVersion: z.literal("1.0.0"),
    oracleId: nullableString,
    layout: nullableString,
    subtypes: strings.nullable(),
    cardManaValue: z.number().nonnegative().nullable(),
    manaValueScope: z.string(),
    text: nullableString,
    textState,
    manaCost: nullableString,
    colorIdentity: strings.nullable(),
    legalities: z.record(z.string(), z.string()).nullable(),
    provenance: provenanceSchema.nullable(),
    conflicts: strings,
    fieldProvenance: z.record(z.string(), provenanceSchema.nullable()).optional(),
    faces: z.array(
        z.object({
            id: z.string().min(1),
            name: z.string().min(1),
            typeLine: nullableString,
            text: nullableString,
            textState,
            manaCost: nullableString,
            manaValue: z.number().nonnegative().nullable(),
            types: strings.nullable(),
            subtypes: strings.nullable(),
            power: nullableString,
            toughness: nullableString,
            producedMana: strings.nullable()
        })
    )
});

export const metadataSchema = z.object({
    knowledge: knowledgeMetadataSchema.optional(),
    colors: strings.default([]),
    colorIdentity: strings.default([]),
    types: strings.default([]),
    type: z.string().default(""),
    text: z.string().default(""),
    manaCost: z.string().default(""),
    manaValue: z.number().nonnegative().nullable().default(null),
    keywords: strings.default([]),
    printings: strings.default([]),
    legalities: z.record(z.string(), z.string()).default({}),
    faces: z
        .array(
            z.object({
                name: z.string(),
                type: z.string(),
                text: z.string(),
                manaCost: z.string(),
                manaValue: z.number().nonnegative().nullable(),
                side: z.string()
            })
        )
        .default([])
});

export const catalogSchema = z
    .object({
        source: z.string().url(),
        sourceDate: z.string().min(1),
        sets: z.array(z.object({ code: z.string(), name: z.string(), releaseDate: z.string().optional() })).default([]),
        cards: z
            .array(
                z.object({
                    name: z.string().trim().min(1).max(200),
                    externalId: z.string().min(1).max(100),
                    metadata: metadataSchema.optional()
                })
            )
            .min(1)
    })
    .superRefine((catalog, context) => {
        const ids = new Set<string>();

        for (const card of catalog.cards) {
            if (ids.has(card.externalId)) {
                context.addIssue({ code: "custom", message: `Identificador duplicado: ${card.externalId}` });
            }

            ids.add(card.externalId);
        }
    });
let optionsCache:
    | Promise<{ sets: { code: string; name: string; releaseDate?: string }[]; types: string[]; keywords: string[] }>
    | undefined;

export function catalogFilterOptions() {
    if (!optionsCache) {
        optionsCache = readFile(path.resolve(__dirname, "../data/catalog.json"), "utf8")
            .then((raw) => {
                const catalog = catalogSchema.parse(JSON.parse(raw));

                return {
                    sets: catalog.sets.sort((a, b) => a.name.localeCompare(b.name)),
                    types: [...new Set(catalog.cards.flatMap((card) => card.metadata?.types ?? []))].sort(),
                    keywords: [...new Set(catalog.cards.flatMap((card) => card.metadata?.keywords ?? []))].sort()
                };
            })
            .catch((error) => {
                optionsCache = undefined;
                throw error;
            });
    }

    return optionsCache;
}

export async function seedCatalog() {
    const catalog = catalogSchema.parse(
        JSON.parse(await readFile(path.resolve(__dirname, "../data/catalog.json"), "utf8"))
    );

    // One transaction prevents a failed import from leaving a partial catalog.
    // Upserts retain card UUIDs and therefore all collection/deck references.
    await AppDataSource.transaction(async (manager) => {
        const repository = manager.getRepository(Card);

        for (let offset = 0; offset < catalog.cards.length; offset += 500) {
            const batch = catalog.cards.slice(offset, offset + 500);
            const legacyIdentity = (name: string) => `mtgjson:${createHash("sha256").update(name).digest("hex")}`;
            const lookupIds = [
                ...new Set(
                    batch.flatMap((card) =>
                        card.externalId.startsWith("oracle:")
                            ? [card.externalId, legacyIdentity(card.name)]
                            : [card.externalId]
                    )
                )
            ];
            const previous = await repository.find({
                where: { externalId: In(lookupIds) },
                select: { externalId: true, metadata: true }
            });
            const byId = new Map(previous.map((card) => [card.externalId, card.metadata]));
            for (const card of batch) {
                if (card.externalId.startsWith("oracle:") && byId.has(legacyIdentity(card.name))) {
                    // A candidate is not an identity proof. Fail the transaction rather than create
                    // a second UUID or reassociate a legacy card using its name alone.
                    throw new Error(
                        `Catalog identity migration requires review: ${card.externalId}; possible legacy identifier ${legacyIdentity(card.name)}`
                    );
                }
            }
            const merged = batch.map((card) => ({
                ...card,
                metadata: mergeCatalogMetadata(byId.get(card.externalId) ?? {}, card.metadata ?? {})
            }));
            await repository.upsert(merged, {
                conflictPaths: ["externalId"],
                skipUpdateIfNoValuesChanged: true
            });
        }
    });

    console.log(`Catálogo disponível: ${catalog.cards.length} cartas (MTGJSON, ${catalog.sourceDate}).`);
}
