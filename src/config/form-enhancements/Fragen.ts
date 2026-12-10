// Auto-generated. Per-entity form-enhancements config for "Fragen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["abend", {"row": ["reihenfolge", "punkte"], "cols": "1fr 1fr"}, "fragetext", {"row": ["antwort_a", "antwort_b"], "cols": "1fr 1fr"}, {"row": ["antwort_c", "antwort_d"], "cols": "1fr 1fr"}, "richtige_antwort", "aktiv"],
  defaults: {
    'punkte': { kind: 'literal', value: 1 },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
