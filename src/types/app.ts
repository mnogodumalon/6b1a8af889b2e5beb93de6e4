import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Quizabende {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    link_kennung?: string;
    status?: LookupValue;
  };
}

export interface Tische {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    abend?: RecordUrl; // applookup -> URL zu 'Quizabende' Record
    tischnummer?: string;
  };
}

export interface Fragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    abend?: RecordUrl; // applookup -> URL zu 'Quizabende' Record
    reihenfolge?: number;
    fragetext?: string;
    antwort_a?: string;
    antwort_b?: string;
    antwort_c?: string;
    antwort_d?: string;
    richtige_antwort?: LookupValue;
    punkte?: number;
    aktiv?: boolean;
  };
}

export interface AntwortenDerTeams {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    abend?: RecordUrl; // applookup -> URL zu 'Quizabende' Record
    frage?: RecordUrl; // applookup -> URL zu 'Fragen' Record
    gewaehlte_antwort?: LookupValue;
    teamname?: string;
    tisch?: RecordUrl; // applookup -> URL zu 'Tische' Record
    teamcode?: string;
    abgegeben_am?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  QUIZABENDE: '6b1a8ae13644d91815e61d7e',
  TISCHE: '6b1a8ae432a0b1a2ae8bf800',
  FRAGEN: '6b1a8ae454b07b39a6ba13ca',
  ANTWORTEN_DER_TEAMS: '6b1a8ae50a6969d672542f5d',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'quizabende': {
    status: [{ key: "geplant", get label() { return lookupLabel('quizabende', 'status', "geplant") ?? "Geplant"; } }, { key: "laeuft", get label() { return lookupLabel('quizabende', 'status', "laeuft") ?? "Läuft"; } }, { key: "beendet", get label() { return lookupLabel('quizabende', 'status', "beendet") ?? "Beendet"; } }],
  },
  'fragen': {
    richtige_antwort: [{ key: "a", get label() { return lookupLabel('fragen', 'richtige_antwort', "a") ?? "A"; } }, { key: "b", get label() { return lookupLabel('fragen', 'richtige_antwort', "b") ?? "B"; } }, { key: "c", get label() { return lookupLabel('fragen', 'richtige_antwort', "c") ?? "C"; } }, { key: "d", get label() { return lookupLabel('fragen', 'richtige_antwort', "d") ?? "D"; } }],
  },
  'antworten_der_teams': {
    gewaehlte_antwort: [{ key: "a", get label() { return lookupLabel('antworten_der_teams', 'gewaehlte_antwort', "a") ?? "A"; } }, { key: "b", get label() { return lookupLabel('antworten_der_teams', 'gewaehlte_antwort', "b") ?? "B"; } }, { key: "c", get label() { return lookupLabel('antworten_der_teams', 'gewaehlte_antwort', "c") ?? "C"; } }, { key: "d", get label() { return lookupLabel('antworten_der_teams', 'gewaehlte_antwort', "d") ?? "D"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'quizabende': {
    'titel': 'string/text',
    'datum': 'date/date',
    'link_kennung': 'string/text',
    'status': 'lookup/radio',
  },
  'tische': {
    'abend': 'applookup/select',
    'tischnummer': 'string/text',
  },
  'fragen': {
    'abend': 'applookup/select',
    'reihenfolge': 'number',
    'fragetext': 'string/textarea',
    'antwort_a': 'string/text',
    'antwort_b': 'string/text',
    'antwort_c': 'string/text',
    'antwort_d': 'string/text',
    'richtige_antwort': 'lookup/radio',
    'punkte': 'number',
    'aktiv': 'bool',
  },
  'antworten_der_teams': {
    'abend': 'applookup/select',
    'frage': 'applookup/select',
    'gewaehlte_antwort': 'lookup/radio',
    'teamname': 'string/text',
    'tisch': 'applookup/select',
    'teamcode': 'string/text',
    'abgegeben_am': 'date/datetimeminute',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
  'quizabende': [
    { field: 'abend', entity: 'tische' },
    { field: 'abend', entity: 'fragen' },
    { field: 'abend', entity: 'antworten_der_teams' },
  ],
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateQuizabende = StripLookup<Quizabende['fields']>;
export type CreateTische = StripLookup<Tische['fields']>;
export type CreateFragen = StripLookup<Fragen['fields']>;
export type CreateAntwortenDerTeams = StripLookup<AntwortenDerTeams['fields']>;