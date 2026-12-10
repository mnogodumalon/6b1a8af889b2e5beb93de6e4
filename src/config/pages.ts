/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "rangliste": {
    "slug": "rangliste",
    "shape": "list",
    "frame": {
      "link": {
        "name": "abend",
        "entity": "quizabende",
        "labelField": "titel"
      }
    },
    "sources": [
      {
        "role": "directory",
        "entity": "quizabende",
        "columns": [
          "titel",
          "datum"
        ],
        "title": "titel",
        "filterable": [],
        "searchable": [],
        "geo": null,
        "linked": true
      },
      {
        "role": "display",
        "entity": "antworten_der_teams",
        "columns": [
          "teamname",
          "gewaehlte_antwort"
        ],
        "title": "teamname",
        "sort": null,
        "per": "abend"
      }
    ],
    "creates": [],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "antworten_der_teams": [
        "abend"
      ]
    }
  }
};
