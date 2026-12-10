/**
 * useQuizabendAnlegenFlow — the plumbing of the flow « Quizabend anlegen », generated from the plan.
 *
 * Writes `quizabende`: asks `titel`, `datum`, `link_kennung`; sets `status` itself.
Writes `tische` SEVERAL times — one record per entry of `flow.lists.tische`; the form is the editor of one entry: asks `tischnummer`; links `abend` ← the created `quizabende`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useQuizabendAnlegenFlow({
 *     steps: { titel: 1, datum: 1, link_kennung: 1, tischnummer: 2 },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <Bound form={flow.forms.quizabende} name="titel" />
 *     <Bound form={flow.forms.quizabende} name="datum" />
 *     <Bound form={flow.forms.quizabende} name="link_kennung" />
 *     <ListEntries list={flow.lists.tische}><Bound form={flow.forms.tische} name="tischnummer" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} variants={flow.actions} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type QuizabendAnlegenFieldKey = 'datum' | 'link_kennung' | 'tischnummer' | 'titel';

export interface QuizabendAnlegenForms {
  quizabende: StepForm<'quizabende'>;
  tische: StepForm<'tische'>;
}

// Alias so the option generics stay readable.
type Key = QuizabendAnlegenFieldKey;

export interface QuizabendAnlegenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"datum": 1, "link_kennung": 1, "tischnummer": 2, "titel": 1};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const QUIZABENDANLEGEN_REVIEW_STEP = 3;
// a label of the plan in the page's language
function labelIn(m: Record<string, string>): string {
  const l = (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'de';
  return m[l.slice(0, 2)] ?? m.de ?? Object.values(m)[0] ?? '';
}
// the ways this flow may END (plan: success.actions) — the review shows one
// button per entry, the chosen one sets these values on the primary record
const ACTION_SETS: Record<string, FormValues> = { 'anlegen': {"status": "geplant"}, 'anlegen-und-starten': {"status": "laeuft"} };

// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useQuizabendAnlegenFlow(options: QuizabendAnlegenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const variantRef = useRef<string | null>(null);   // the end action the person chose (PV-14)
  const quizabende = useStepForm('quizabende', {
    fields: ["titel", "datum", "link_kennung"],
    steps: only(steps, ["titel", "datum", "link_kennung"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["titel", "datum", "link_kennung"]),
    messages: only(options.messages as Record<string, string> | undefined, ["titel", "datum", "link_kennung"]),
  });
  const tische = useStepForm('tische', {
    fields: ["tischnummer"],
    steps: only(steps, ["tischnummer"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["tischnummer"]),
    messages: only(options.messages as Record<string, string> | undefined, ["tischnummer"]),
  });
  const [tischeEntries, setTischeEntries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('quizabend-anlegen', 'list:tische') ?? []);
  useEffect(() => { writeJourneyExtra('quizabend-anlegen', 'list:tische', tischeEntries.length ? tischeEntries : null); }, [tischeEntries]);
  const forms: QuizabendAnlegenForms = { quizabende, tische };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [quizabende];
  const allForms: StepForm[] = [quizabende, tische];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // a fixed value the flow sets itself, as a review row with the link that changes it
  const setting = (entity: EntityKey, field: string, value: unknown): SummaryItem => ({
    key: `setting:${entity}.${field}`, label: labelOf(entity, field),
    value: optionsOf(entity, field).find(o => o.key === String(value))?.label ?? String(value ?? ''),
    href: `#/verwaltung/anwendung?line=intent:quizabend-anlegen:write:${entity}.${field}`,
  });
  const picks = {
  };

  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    tische: {
      entries: tischeEntries,
      count: tischeEntries.length,
      label: nounOne('tische', entityLabel('tische')),
      /** Validates the editor and takes its values as one more `tische`; false when a required field is empty. */
      add: (): boolean => {
        if (!tische.validate()) return false;
        const rows = tische.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = tische.payload();
        const labels = { ...tische.labels };
        setTischeEntries(list => [...list, { id, values, labels, rows }]);
        tische.reset();
        return true;
      },
      remove: (id: string) => setTischeEntries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = tischeEntries.find(x => x.id === id);
        if (!e) return;
        setTischeEntries(list => list.filter(x => x.id !== id));
        tische.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    {
      key: 'quizabende', entity: 'quizabende', form: quizabende, label: nounOne('quizabende', entityLabel('quizabende')), primary: true,
      values: (): FormValues => ({
        status: policyFixedValue('quizabende', 'status') ?? "geplant",
        ...(variantRef.current ? ACTION_SETS[variantRef.current] ?? {} : {}),
      }),

      // the review shows what this step sets itself — changeable on „Deine Anwendung“, not here
      settings: () => [setting('quizabende', 'status', policyFixedValue('quizabende', 'status') ?? "geplant")],
    },
    ...tischeEntries.map((entry, i) => ({
      key: `tische:${entry.id}`, entity: 'tische', label: `${nounOne('tische', entityLabel('tische'))} ${i + 1}`,
      needs: ['quizabende'],
      link: { abend: 'quizabende' },
      values: (): FormValues => ({
        ...entry.values,
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `tische:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'quizabend-anlegen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('titel'); if (v !== null && isEmptyValue(quizabende.get('titel'))) (quizabende.set as (k: string, v: unknown) => void)('titel', coerce(quizabende, 'titel', v)); }
    { const v = linkedParams.get('datum'); if (v !== null && isEmptyValue(quizabende.get('datum'))) (quizabende.set as (k: string, v: unknown) => void)('datum', coerce(quizabende, 'datum', v)); }
    { const v = linkedParams.get('link_kennung'); if (v !== null && isEmptyValue(quizabende.get('link_kennung'))) (quizabende.set as (k: string, v: unknown) => void)('link_kennung', coerce(quizabende, 'link_kennung', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: QuizabendAnlegenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: QuizabendAnlegenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['tischnummer'] !== n || (hasValues(tische) ? lists.tische.add() : tischeEntries.length > 0 || tische.validate()));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); tische.reset(); setTischeEntries([]); };

  /** The ways this flow may end — spread as `variants={flow.actions}` onto <SummaryStep> (PV-14). */
  const flowActions = [
    { id: 'anlegen', label: labelIn({"de": "Anlegen", "en": "Create"}), confirm: () => { variantRef.current = 'anlegen'; return submit.run(); } },
    { id: 'anlegen-und-starten', label: labelIn({"de": "Anlegen und starten", "en": "Create and start"}), confirm: () => { variantRef.current = 'anlegen-und-starten'; return submit.run(); } },
  ];
  return {
    slug: 'quizabend-anlegen' as const,
    draftKey: 'quizabend-anlegen' as const,    actions: flowActions,    entity: 'quizabende' as const,
    form: quizabende,
    forms, formList, picks, submit, steps, lists,    reviewStep: QUIZABENDANLEGEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type QuizabendAnlegenFlow = ReturnType<typeof useQuizabendAnlegenFlow>;
