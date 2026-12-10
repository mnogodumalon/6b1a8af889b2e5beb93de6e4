/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'quizabende'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.quizabende.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.quizabende.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.quizabende.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.quizabende              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   quizabende: titel, datum, link_kennung, status  ·  ← tische (list + contextual +) · ← fragen (list + contextual +) · ← antworten_der_teams (list + contextual +)
 *   tische: abend, tischnummer  ·  → quizabende · ← antworten_der_teams (list + contextual +)
 *   fragen: abend, reihenfolge, fragetext, antwort_a, antwort_b, antwort_c, antwort_d, richtige_antwort, …  ·  → quizabende · ← antworten_der_teams (list + contextual +)
 *   antworten_der_teams: abend, frage, gewaehlte_antwort, teamname, tisch, teamcode, abgegeben_am  ·  → quizabende · → fragen · → tische
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Quizabende, Tische, Fragen, AntwortenDerTeams } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichTische, enrichFragen, enrichAntwortenDerTeams } from '@/lib/enrich';
import type { EnrichedTische, EnrichedFragen, EnrichedAntwortenDerTeams } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { QuizabendeDialog, type QuizabendeDialogDefaults } from '@/components/dialogs/QuizabendeDialog';
import { QuizabendeDetails } from '@/components/details/QuizabendeDetails';
import { TischeDialog, type TischeDialogDefaults } from '@/components/dialogs/TischeDialog';
import { TischeDetails } from '@/components/details/TischeDetails';
import { FragenDialog, type FragenDialogDefaults } from '@/components/dialogs/FragenDialog';
import { FragenDetails } from '@/components/details/FragenDetails';
import { AntwortenDerTeamsDialog, type AntwortenDerTeamsDialogDefaults } from '@/components/dialogs/AntwortenDerTeamsDialog';
import { AntwortenDerTeamsDetails } from '@/components/details/AntwortenDerTeamsDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'quizabende'; record: Quizabende }
  | { type: 'tische'; record: EnrichedTische }
  | { type: 'fragen'; record: EnrichedFragen }
  | { type: 'antwortenDerTeams'; record: EnrichedAntwortenDerTeams };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  quizabende: EntityCrudApi<Quizabende, QuizabendeDialogDefaults>;
  tische: EntityCrudApi<Tische, TischeDialogDefaults>;
  fragen: EntityCrudApi<Fragen, FragenDialogDefaults>;
  antwortenDerTeams: EntityCrudApi<AntwortenDerTeams, AntwortenDerTeamsDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { quizabende: Quizabende[]; tische: EnrichedTische[]; fragen: EnrichedFragen[]; antwortenDerTeams: EnrichedAntwortenDerTeams[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [quizabendeDialog, setQuizabendeDialog] = useState<{ defaults?: QuizabendeDialogDefaults; editing?: Quizabende } | null>(null);
  const [tischeDialog, setTischeDialog] = useState<{ defaults?: TischeDialogDefaults; editing?: Tische } | null>(null);
  const [fragenDialog, setFragenDialog] = useState<{ defaults?: FragenDialogDefaults; editing?: Fragen } | null>(null);
  const [antwortenDerTeamsDialog, setAntwortenDerTeamsDialog] = useState<{ defaults?: AntwortenDerTeamsDialogDefaults; editing?: AntwortenDerTeams } | null>(null);
  const enrichedTische = useMemo(() => enrichTische(data.tische, { quizabendeMap: data.quizabendeMap }), [data.tische, data.quizabendeMap]);
  const enrichedFragen = useMemo(() => enrichFragen(data.fragen, { quizabendeMap: data.quizabendeMap }), [data.fragen, data.quizabendeMap]);
  const enrichedAntwortenDerTeams = useMemo(() => enrichAntwortenDerTeams(data.antwortenDerTeams, { quizabendeMap: data.quizabendeMap, fragenMap: data.fragenMap, tischeMap: data.tischeMap }), [data.antwortenDerTeams, data.quizabendeMap, data.fragenMap, data.tischeMap]);

  function detailQuizabende(record: Quizabende, push = false) {
    const item: OverlayItem = { type: 'quizabende', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitQuizabende(fields: Quizabende['fields']) {
    const editing = quizabendeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setQuizabende(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateQuizabendeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('quizabende')} — ${t('crud_updated')}`, async () => {
        data.setQuizabende(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateQuizabendeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('quizabende', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createQuizabendeEntry(fields);
      undoToast(`${appLabel('quizabende')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('quizabende', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailTische(record: Tische, push = false) {
    const rec = enrichedTische.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'tische', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitTische(fields: Tische['fields']) {
    const editing = tischeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setTische(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateTischeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('tische')} — ${t('crud_updated')}`, async () => {
        data.setTische(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateTischeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('tische', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createTischeEntry(fields);
      undoToast(`${appLabel('tische')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('tische', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailFragen(record: Fragen, push = false) {
    const rec = enrichedFragen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'fragen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFragen(fields: Fragen['fields']) {
    const editing = fragenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFragen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFragenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('fragen')} — ${t('crud_updated')}`, async () => {
        data.setFragen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFragenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('fragen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFragenEntry(fields);
      undoToast(`${appLabel('fragen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('fragen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailAntwortenDerTeams(record: AntwortenDerTeams, push = false) {
    const rec = enrichedAntwortenDerTeams.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'antwortenDerTeams', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAntwortenDerTeams(fields: AntwortenDerTeams['fields']) {
    const editing = antwortenDerTeamsDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAntwortenDerTeams(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAntwortenDerTeam(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('antworten_der_teams')} — ${t('crud_updated')}`, async () => {
        data.setAntwortenDerTeams(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAntwortenDerTeam(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('antworten_der_teams', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAntwortenDerTeam(fields);
      undoToast(`${appLabel('antworten_der_teams')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('antworten_der_teams', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <QuizabendeDialog
        open={quizabendeDialog !== null}
        onClose={() => setQuizabendeDialog(null)}
        onSubmit={submitQuizabende}
        defaultValues={quizabendeDialog?.defaults}
        recordId={quizabendeDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Quizabende']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Quizabende']}
      />
      <TischeDialog
        open={tischeDialog !== null}
        onClose={() => setTischeDialog(null)}
        onSubmit={submitTische}
        defaultValues={tischeDialog?.defaults}
        recordId={tischeDialog?.editing?.record_id}
        quizabendeList={data.quizabende}
        enablePhotoScan={AI_PHOTO_SCAN['Tische']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Tische']}
      />
      <FragenDialog
        open={fragenDialog !== null}
        onClose={() => setFragenDialog(null)}
        onSubmit={submitFragen}
        defaultValues={fragenDialog?.defaults}
        recordId={fragenDialog?.editing?.record_id}
        quizabendeList={data.quizabende}
        enablePhotoScan={AI_PHOTO_SCAN['Fragen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Fragen']}
      />
      <AntwortenDerTeamsDialog
        open={antwortenDerTeamsDialog !== null}
        onClose={() => setAntwortenDerTeamsDialog(null)}
        onSubmit={submitAntwortenDerTeams}
        defaultValues={antwortenDerTeamsDialog?.defaults}
        recordId={antwortenDerTeamsDialog?.editing?.record_id}
        quizabendeList={data.quizabende}
        fragenList={data.fragen}
        tischeList={data.tische}
        enablePhotoScan={AI_PHOTO_SCAN['AntwortenDerTeams']}
        enablePhotoLocation={AI_PHOTO_LOCATION['AntwortenDerTeams']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'quizabende') {
            return (
              <>
                <RecordHeader title={displayNameOf('quizabende', top.record.fields as Record<string, unknown>) || appLabel('quizabende')} subtitle={top.record.fields.datum ? formatDate(top.record.fields.datum) : undefined} />
                <QuizabendeDetails
                  record={top.record}
                  tischeList={data.tische}
                  onOpenTische={(r) => detailTische(r, true)}
                  onAddTische={perms.canWrite('tische') ? () => setTischeDialog({ defaults: { abend: createRecordUrl(APP_IDS.QUIZABENDE, top.record.record_id) } }) : undefined}
                  fragenList={data.fragen}
                  onOpenFragen={(r) => detailFragen(r, true)}
                  onAddFragen={perms.canWrite('fragen') ? () => setFragenDialog({ defaults: { abend: createRecordUrl(APP_IDS.QUIZABENDE, top.record.record_id) } }) : undefined}
                  antwortenDerTeamsList={data.antwortenDerTeams}
                  onOpenAntwortenDerTeams={(r) => detailAntwortenDerTeams(r, true)}
                  onAddAntwortenDerTeams={perms.canWrite('antworten_der_teams') ? () => setAntwortenDerTeamsDialog({ defaults: { abend: createRecordUrl(APP_IDS.QUIZABENDE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'tische') {
            return (
              <>
                <RecordHeader title={displayNameOf('tische', top.record.fields as Record<string, unknown>) || appLabel('tische')} subtitle={undefined} />
                <TischeDetails
                  record={top.record}
                  quizabendeList={data.quizabende}
                  onOpenQuizabende={(r) => detailQuizabende(r, true)}
                  antwortenDerTeamsList={data.antwortenDerTeams}
                  onOpenAntwortenDerTeams={(r) => detailAntwortenDerTeams(r, true)}
                  onAddAntwortenDerTeams={perms.canWrite('antworten_der_teams') ? () => setAntwortenDerTeamsDialog({ defaults: { tisch: createRecordUrl(APP_IDS.TISCHE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'fragen') {
            return (
              <>
                <RecordHeader title={displayNameOf('fragen', top.record.fields as Record<string, unknown>) || appLabel('fragen')} subtitle={undefined} />
                <FragenDetails
                  record={top.record}
                  quizabendeList={data.quizabende}
                  onOpenQuizabende={(r) => detailQuizabende(r, true)}
                  antwortenDerTeamsList={data.antwortenDerTeams}
                  onOpenAntwortenDerTeams={(r) => detailAntwortenDerTeams(r, true)}
                  onAddAntwortenDerTeams={perms.canWrite('antworten_der_teams') ? () => setAntwortenDerTeamsDialog({ defaults: { frage: createRecordUrl(APP_IDS.FRAGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'antwortenDerTeams') {
            return (
              <>
                <RecordHeader title={displayNameOf('antworten_der_teams', top.record.fields as Record<string, unknown>) || appLabel('antworten_der_teams')} subtitle={top.record.fields.abgegeben_am ? formatDate(top.record.fields.abgegeben_am) : undefined} />
                <AntwortenDerTeamsDetails
                  record={top.record}
                  quizabendeList={data.quizabende}
                  onOpenQuizabende={(r) => detailQuizabende(r, true)}
                  fragenList={data.fragen}
                  onOpenFragen={(r) => detailFragen(r, true)}
                  tischeList={data.tische}
                  onOpenTische={(r) => detailTische(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'quizabende') return perms.canWrite('quizabende');
          if (top.type === 'tische') return perms.canWrite('tische');
          if (top.type === 'fragen') return perms.canWrite('fragen');
          if (top.type === 'antwortenDerTeams') return perms.canWrite('antworten_der_teams');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'quizabende') setQuizabendeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'tische') setTischeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'fragen') setFragenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'antwortenDerTeams') setAntwortenDerTeamsDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    quizabende: {
      openCreate: (defaults?: QuizabendeDialogDefaults) => (perms.canWrite('quizabende') ? setQuizabendeDialog({ defaults }) : refuse()),
      openEdit: (record: Quizabende) => (perms.canWrite('quizabende') ? setQuizabendeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Quizabende) => detailQuizabende(record, false),
      canWrite: perms.canWrite('quizabende'),
    },
    tische: {
      openCreate: (defaults?: TischeDialogDefaults) => (perms.canWrite('tische') ? setTischeDialog({ defaults }) : refuse()),
      openEdit: (record: Tische) => (perms.canWrite('tische') ? setTischeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Tische) => detailTische(record, false),
      canWrite: perms.canWrite('tische'),
    },
    fragen: {
      openCreate: (defaults?: FragenDialogDefaults) => (perms.canWrite('fragen') ? setFragenDialog({ defaults }) : refuse()),
      openEdit: (record: Fragen) => (perms.canWrite('fragen') ? setFragenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Fragen) => detailFragen(record, false),
      canWrite: perms.canWrite('fragen'),
    },
    antwortenDerTeams: {
      openCreate: (defaults?: AntwortenDerTeamsDialogDefaults) => (perms.canWrite('antworten_der_teams') ? setAntwortenDerTeamsDialog({ defaults }) : refuse()),
      openEdit: (record: AntwortenDerTeams) => (perms.canWrite('antworten_der_teams') ? setAntwortenDerTeamsDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: AntwortenDerTeams) => detailAntwortenDerTeams(record, false),
      canWrite: perms.canWrite('antworten_der_teams'),
    },
    enriched: { quizabende: data.quizabende, tische: enrichedTische, fragen: enrichedFragen, antwortenDerTeams: enrichedAntwortenDerTeams },
  };
}
