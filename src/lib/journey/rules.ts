/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'quizabende' | 'tische' | 'fragen' | 'antworten_der_teams';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "quizabende": "titel" | "link_kennung";
  "tische": "tischnummer";
  "fragen": "fragetext" | "antwort_a" | "antwort_b" | "antwort_c" | "antwort_d";
  "antworten_der_teams": "teamname" | "teamcode";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "quizabende": never;
  "tische": "abend";
  "fragen": "abend";
  "antworten_der_teams": "abend" | "frage" | "tisch";
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "quizabende": {
    "key": "quizabende",
    "appId": "6b1a8ae13644d91815e61d7e",
    "label": "Quizabende",
    "pascal": "Quizabende",
    "single": "QuizabendeEntry"
  },
  "tische": {
    "key": "tische",
    "appId": "6b1a8ae432a0b1a2ae8bf800",
    "label": "Tische",
    "pascal": "Tische",
    "single": "TischeEntry"
  },
  "fragen": {
    "key": "fragen",
    "appId": "6b1a8ae454b07b39a6ba13ca",
    "label": "Fragen",
    "pascal": "Fragen",
    "single": "FragenEntry"
  },
  "antworten_der_teams": {
    "key": "antworten_der_teams",
    "appId": "6b1a8ae50a6969d672542f5d",
    "label": "Antworten der Teams",
    "pascal": "AntwortenDerTeams",
    "single": "AntwortenDerTeam"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "quizabende": {
    "titel": {
      "key": "titel",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Titel des Abends",
      "writable": true,
      "maxLength": 4000
    },
    "datum": {
      "key": "datum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Datum",
      "writable": true
    },
    "link_kennung": {
      "key": "link_kennung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Link-Kennung für den QR-Code",
      "writable": true,
      "maxLength": 4000
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Status des Abends",
      "writable": true,
      "options": [
        "geplant",
        "laeuft",
        "beendet"
      ]
    }
  },
  "tische": {
    "abend": {
      "key": "abend",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Abend",
      "writable": true,
      "targetAppId": "6b1a8ae13644d91815e61d7e",
      "targetEntity": "quizabende"
    },
    "tischnummer": {
      "key": "tischnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Tischnummer",
      "writable": true,
      "maxLength": 4000
    }
  },
  "fragen": {
    "abend": {
      "key": "abend",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Abend",
      "writable": true,
      "targetAppId": "6b1a8ae13644d91815e61d7e",
      "targetEntity": "quizabende"
    },
    "reihenfolge": {
      "key": "reihenfolge",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Reihenfolge",
      "writable": true
    },
    "fragetext": {
      "key": "fragetext",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": true,
      "label": "Fragetext",
      "writable": true
    },
    "antwort_a": {
      "key": "antwort_a",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Antwort A",
      "writable": true,
      "maxLength": 4000
    },
    "antwort_b": {
      "key": "antwort_b",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Antwort B",
      "writable": true,
      "maxLength": 4000
    },
    "antwort_c": {
      "key": "antwort_c",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Antwort C",
      "writable": true,
      "maxLength": 4000
    },
    "antwort_d": {
      "key": "antwort_d",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Antwort D",
      "writable": true,
      "maxLength": 4000
    },
    "richtige_antwort": {
      "key": "richtige_antwort",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Richtige Antwort",
      "writable": true,
      "options": [
        "a",
        "b",
        "c",
        "d"
      ]
    },
    "punkte": {
      "key": "punkte",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Punkte",
      "writable": true
    },
    "aktiv": {
      "key": "aktiv",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Frage ist gerade aktiv",
      "writable": true
    }
  },
  "antworten_der_teams": {
    "abend": {
      "key": "abend",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Abend",
      "writable": true,
      "targetAppId": "6b1a8ae13644d91815e61d7e",
      "targetEntity": "quizabende"
    },
    "frage": {
      "key": "frage",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Frage",
      "writable": true,
      "targetAppId": "6b1a8ae454b07b39a6ba13ca",
      "targetEntity": "fragen"
    },
    "gewaehlte_antwort": {
      "key": "gewaehlte_antwort",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Deine Antwort",
      "writable": true,
      "options": [
        "a",
        "b",
        "c",
        "d"
      ]
    },
    "teamname": {
      "key": "teamname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Teamname",
      "writable": true,
      "maxLength": 4000
    },
    "tisch": {
      "key": "tisch",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Tisch",
      "writable": true,
      "targetAppId": "6b1a8ae432a0b1a2ae8bf800",
      "targetEntity": "tische"
    },
    "teamcode": {
      "key": "teamcode",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Teamcode",
      "writable": true,
      "maxLength": 4000
    },
    "abgegeben_am": {
      "key": "abgegeben_am",
      "fulltype": "date/datetimeminute",
      "kind": "datetime",
      "required": false,
      "label": "Abgegeben am",
      "writable": true
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "quizabende": [
    {
      "kind": "choice",
      "field": "status",
      "count": 3
    }
  ],
  "tische": [
    {
      "kind": "record",
      "field": "abend",
      "targetEntity": "quizabende"
    }
  ],
  "fragen": [
    {
      "kind": "choice",
      "field": "richtige_antwort",
      "count": 4
    },
    {
      "kind": "record",
      "field": "abend",
      "targetEntity": "quizabende"
    }
  ],
  "antworten_der_teams": [
    {
      "kind": "choice",
      "field": "gewaehlte_antwort",
      "count": 4
    },
    {
      "kind": "record",
      "field": "abend",
      "targetEntity": "quizabende"
    },
    {
      "kind": "record",
      "field": "frage",
      "targetEntity": "fragen"
    },
    {
      "kind": "record",
      "field": "tisch",
      "targetEntity": "tische"
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "quizabende": [
    "titel"
  ],
  "tische": [
    "tischnummer"
  ],
  "fragen": [
    "antwort_a"
  ],
  "antworten_der_teams": [
    "teamname"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
