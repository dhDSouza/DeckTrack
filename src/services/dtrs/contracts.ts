/** Public integration DTOs only. Planned semantic contracts do not imply implemented analysis. */
export const CONTRACT_VERSION = "0.1.0" as const;
export type Versioned = { contractVersion: typeof CONTRACT_VERSION; version: string };
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type Status = "unknown" | "not_implemented" | "experimental" | "available" | "unsupported";
export type Completeness = "present" | "known_empty" | "unknown";
export interface CardFaceInput {
    id: string;
    name: string;
    typeLine: string | null;
    text: string | null;
    manaCost: string | null;
    manaValue: number | null;
}
export interface CardInput {
    id: string;
    catalogId: string;
    name: string;
    layout: string | null;
    faces: CardFaceInput[];
    types: string[] | null;
    subtypes: string[] | null;
    manaCost: string | null;
    manaValue: number | null;
    colorIdentity: string[] | null;
    legalities: Record<string, string> | null;
    text: string | null;
    completeness: Record<string, Completeness>;
}
export interface DeckInput {
    contractVersion: typeof CONTRACT_VERSION;
    format: string;
    entries: { card: CardInput; quantity: number; commander: boolean }[];
    declaredArchetype: string | null;
    declaredObjective: string | null;
}
export interface SnapshotReference {
    version: string;
    sha256: string;
}
export interface KnowledgeSnapshot extends Versioned {
    cards: SnapshotReference;
    rules: SnapshotReference | null;
    rulings: SnapshotReference | null;
    combos: SnapshotReference | null;
    profiles: SnapshotReference | null;
}
export interface AnalysisOptions {
    contractVersion: typeof CONTRACT_VERSION;
    configVersion: string;
    seed: number;
    simulationBudget: number;
}
export interface Evidence {
    id: string;
    cardIds: string[];
    faceId: string | null;
    excerpt: string | null;
    pattern: string | null;
    ruleReferences: string[];
    conditions: string[];
    classifierVersion: string;
}
export interface CoverageReport extends Versioned {
    data: { known: number; total: number };
    classification: { known: number | null; total: number };
    dimensions: { known: number | null; total: number };
    limitations: string[];
}
export interface MetricResult extends Versioned {
    id: string;
    value: number | null;
    unit: string;
    status: Status;
    evidenceIds: string[];
    assumptions: string[];
    coverage: CoverageReport;
    limitations: string[];
}
/** Planned DET representation; no taxonomy or parser is supplied in phase 0. */
export interface EffectProfile extends Versioned {
    cardId: string;
    status: Status;
    properties: { id: string; categoryId: string; evidenceIds: string[] }[];
    abilities: {
        id: string;
        faceId: string;
        kind: "triggered" | "activated" | "static" | "replacement" | "spell" | "unknown";
        interpretation: Status;
        costs: Json[];
        events: Json[];
        effects: Json[];
        conditions: Json[];
        evidenceIds: string[];
    }[];
}
export interface InteractionRule extends Versioned {
    id: string;
    sourceCategoryId: string;
    targetCategoryId: string;
    relation: "enable" | "supply" | "amplify" | "protect" | "conflict";
    baseWeight: number;
    predicates: Json[];
    rationale: string;
    ruleReferences: string[];
    positiveExamples: string[];
    negativeExamples: string[];
    status: "experimental" | "validated";
}
export interface InteractionEvidence extends Versioned {
    id: string;
    ruleId: string;
    sourceAbilityId: string;
    targetAbilityId: string;
    weight: number;
    compatibility: number | null;
    efficiency: number | null;
    availability: number | null;
    result: MetricResult;
    conditions: string[];
}
export interface StrategicEngine extends Versioned {
    id: string;
    inputs: Json[];
    outputs: Json[];
    requiredPieces: { cardId: string; quantity: number; zone: string }[];
    alternatives: string[][];
    states: Json[];
    conditions: string[];
    evidenceIds: string[];
    outcomes: string[];
}
export interface ComboEvidence extends Versioned {
    variantId: string;
    engine: StrategicEngine;
    listStatus: "complete" | "partial" | "incompatible" | "unknown";
    executability: Status;
    requirements: string[];
    initialCost: Json | null;
    repeatability: string | null;
    vulnerabilities: string[];
}
export interface CardContribution extends Versioned {
    cardId: string;
    result: MetricResult;
    components: {
        id: "B" | "S" | "C" | "R" | "E" | "A";
        metric: MetricResult;
        appliedWeight: number | null;
        applicable: boolean | null;
    }[];
    appliedPenaltyWeight: number | null;
    denominator: number | null;
    attributionRuleVersion: string | null;
}
export interface ScoringConfig extends Versioned {
    status: "draft" | "approved";
    weights: Record<string, number>;
    penaltyWeight: number;
    minimumCoverage: number;
    applicabilityRulesVersion: string;
    normalizationVersion: string;
}
export interface AnalysisRequest {
    deck: DeckInput;
    knowledge: KnowledgeSnapshot;
    options: AnalysisOptions;
}
export interface AnalysisResult extends Versioned {
    status: Status;
    legality: { status: "legal" | "illegal" | "unknown" | "unsupported"; evidenceIds: string[]; limitations: string[] };
    dimensions: MetricResult[];
    qualityScore: MetricResult | null;
    powerScore: MetricResult | null;
    bracketEstimate: MetricResult | null;
    coverage: CoverageReport;
    evidence: Evidence[];
    limitations: string[];
    provenance: {
        algorithmVersion: string;
        requestSha256: string;
        knowledge: KnowledgeSnapshot;
        options: AnalysisOptions;
    };
}
/** Future injected private package. No default implementation or runtime dependency. */
export interface DtrsCore {
    analyze(request: AnalysisRequest): AnalysisResult;
}
/** Execution metadata must stay outside deterministic results. */
export interface ExecutionMetadata {
    startedAt: string;
    durationMs: number;
}
