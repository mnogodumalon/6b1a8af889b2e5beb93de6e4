// Auto-generated. Per-entity form-enhancements config for "Antworten der Teams".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["teamname", "abend", "frage", "gewaehlte_antwort", {"row": ["tisch", "teamcode"], "cols": "1fr 1fr"}, "abgegeben_am"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
