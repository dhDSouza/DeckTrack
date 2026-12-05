import { Entity, Column, PrimaryGeneratedColumn } from "typeorm";

export type CardMetadata = {
    knowledge?: {
        schemaVersion: string;
        oracleId: string | null;
        layout: string | null;
        subtypes: string[] | null;
        cardManaValue: number | null;
        manaValueScope: string;
        text: string | null;
        textState: "present" | "known_empty" | "unknown";
        manaCost: string | null;
        colorIdentity: string[] | null;
        legalities: Record<string, string> | null;
        faces: {
            id: string;
            name: string;
            typeLine: string | null;
            text: string | null;
            textState: "present" | "known_empty" | "unknown";
            manaCost: string | null;
            manaValue: number | null;
            types: string[] | null;
            subtypes: string[] | null;
            power: string | null;
            toughness: string | null;
            producedMana: string[] | null;
        }[];
        provenance: {
            source: string;
            url: string;
            version: string;
            sha256: string;
            parserVersion: string;
            effectiveDate: string | null;
        } | null;
        conflicts: string[];
        fieldProvenance?: Record<
            string,
            {
                source: string;
                url: string;
                version: string;
                sha256: string;
                parserVersion: string;
                effectiveDate: string | null;
            } | null
        >;
    };
    colors?: string[];
    colorIdentity?: string[];
    types?: string[];
    type?: string;
    text?: string;
    manaCost?: string;
    manaValue?: number | null;
    keywords?: string[];
    printings?: string[];
    legalities?: Record<string, string>;
    faces?: { name: string; type: string; text: string; manaCost: string; manaValue: number | null; side: string }[];
};

@Entity("cards")
export class Card {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "varchar", length: 200 })
    name: string;

    @Column({ type: "varchar", length: 100, nullable: true, unique: true })
    externalId: string | null;

    @Column({ type: "jsonb", default: () => "'{}'::jsonb" })
    metadata: CardMetadata;
}
