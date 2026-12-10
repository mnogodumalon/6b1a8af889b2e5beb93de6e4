import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconTrophy, IconPlayerPlay, IconFlag, IconQuestionMark } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor } from '@/config/plan';
import type { Quizabende, Fragen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey, formatDate } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { RecordDoorLink } from '@/components/widgets/RecordDoorLink';
import { Button } from '@/components/ui/button';

const LETTERS = ['a', 'b', 'c', 'd'] as const;

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { quizabende, fragen, antwortenDerTeams } = data;
  const clock = useClock();
  const [pickedId, setPickedId] = useState<string | null>(null);

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'quizabende') {
        const k = lookupKey(top.record.fields.status);
        if (k === 'geplant') {
          const go = flowActionFor('quizabende', 'status', top.record.record_id, 'laeuft');
          return go ? { label: tx('Abend starten'), onClick: go } : undefined;
        }
        if (k === 'laeuft') {
          const go = flowActionFor('quizabende', 'status', top.record.record_id, 'beendet');
          return go ? { label: tx('Abend beenden'), onClick: go } : undefined;
        }
      }
      if (top.type === 'fragen' && !top.record.fields.aktiv) {
        const go = flowActionFor('fragen', 'aktiv', top.record.record_id, 'true');
        return go ? { label: tx('Frage aktiv schalten'), onClick: go } : undefined;
      }
      return undefined;
    },
  });

  // Which evening is in focus: running one, else next planned, else latest.
  const evening: Quizabende | undefined = useMemo(() => {
    const picked = quizabende.find(q => q.record_id === pickedId);
    if (picked) return picked;
    const byDate = [...quizabende].sort((a, b) => (a.fields.datum ?? '').localeCompare(b.fields.datum ?? ''));
    const today = format(clock, 'yyyy-MM-dd');
    return byDate.find(q => lookupKey(q.fields.status) === 'laeuft')
      ?? byDate.find(q => lookupKey(q.fields.status) === 'geplant' && (q.fields.datum ?? '') >= today)
      ?? byDate[byDate.length - 1];
  }, [quizabende, pickedId, clock]);

  const eveId = evening?.record_id;
  const status = evening ? lookupKey(evening.fields.status) : undefined;

  const eveFragen = useMemo(
    () => fragen.filter(f => extractRecordId(f.fields.abend) === eveId)
      .sort((a, b) => (a.fields.reihenfolge ?? 0) - (b.fields.reihenfolge ?? 0)),
    [fragen, eveId],
  );
  const eveAntworten = useMemo(
    () => antwortenDerTeams.filter(a => extractRecordId(a.fields.abend) === eveId),
    [antwortenDerTeams, eveId],
  );
  const frageById = useMemo(() => new Map(eveFragen.map(f => [f.record_id, f])), [eveFragen]);

  const activeFrage: Fragen | undefined = eveFragen.find(f => f.fields.aktiv);
  const activeAntworten = activeFrage
    ? eveAntworten.filter(a => extractRecordId(a.fields.frage) === activeFrage.record_id)
    : [];
  const dist: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
  activeAntworten.forEach(a => { const k = lookupKey(a.fields.gewaehlte_antwort); if (k) dist[k] = (dist[k] ?? 0) + 1; });

  // Leaderboard: team = name + table, points for each correct answer.
  const ranking = useMemo(() => {
    const teams = new Map<string, { name: string; tisch: string; punkte: number; richtig: number; antworten: number }>();
    for (const a of eveAntworten) {
      const f = frageById.get(extractRecordId(a.fields.frage) ?? '');
      if (!f) continue;
      const tischId = extractRecordId(a.fields.tisch) ?? '';
      const name = (a.fields.teamname ?? '').trim();
      const key = `${name.toLowerCase()}|${tischId}`;
      const t = teams.get(key) ?? { name, tisch: tischId, punkte: 0, richtig: 0, antworten: 0 };
      t.antworten += 1;
      if (lookupKey(a.fields.gewaehlte_antwort) === lookupKey(f.fields.richtige_antwort)) {
        t.richtig += 1;
        t.punkte += f.fields.punkte ?? 1;
      }
      teams.set(key, t);
    }
    return [...teams.values()].sort((x, y) => y.punkte - x.punkte || x.name.localeCompare(y.name));
  }, [eveAntworten, frageById]);

  const tischName = (id: string) => data.tischeMap?.get?.(id)?.fields.tischnummer ?? '';

  const upcoming = eveFragen.filter(f => !f.fields.aktiv);
  const nextFrage = upcoming[0];
  const activateGo = (f: Fragen) => flowActionFor('fragen', 'aktiv', f.record_id, 'true');

  const evNamen = namen(ranking.slice(0, 2).map(r => r.name));
  let context: string;
  if (!evening) context = tx('Lege deinen ersten Quizabend an.');
  else if (status === 'laeuft' && activeFrage) context = tx`„${evening.fields.titel ?? ''}“ läuft — ${activeAntworten.length} Antworten auf die aktive Frage${ranking.length ? `, vorn: ${evNamen}` : ''}.`;
  else if (status === 'laeuft') context = tx`„${evening.fields.titel ?? ''}“ läuft, aber noch ohne aktive Frage.`;
  else if (status === 'geplant') context = tx`„${evening.fields.titel ?? ''}“ ist für ${formatDate(evening.fields.datum)} geplant.`;
  else context = tx`„${evening.fields.titel ?? ''}“ ist beendet${ranking.length ? tx` — Sieger: ${evNamen}` : ''}.`;

  const statusWord = (k?: string) => k === 'laeuft' ? tx('Läuft') : k === 'geplant' ? tx('Geplant') : tx('Beendet');

  const startGo = evening && status === 'geplant' ? flowActionFor('quizabende', 'status', evening.record_id, 'laeuft') : null;
  const endGo = evening && status === 'laeuft' ? flowActionFor('quizabende', 'status', evening.record_id, 'beendet') : null;

  const hero = evening && status === 'laeuft' && !activeFrage && nextFrage && activateGo(nextFrage)
    ? (
      <HeroBanner
        icon={<IconAlertTriangle size={18} />}
        action={{ label: tx('Nächste Frage aktivieren'), onClick: () => activateGo(nextFrage)?.() }}
      >
        {tx`Der Abend läuft, aber keine Frage ist aktiv — die Gäste sehen nichts. Nächste: Frage ${nextFrage.fields.reihenfolge ?? ''}.`}
      </HeroBanner>
    )
    : undefined;

  const kpis = evening ? (
    <StatStrip>
      <StatStripItem title={tx('Antworten (aktive Frage)')} value={activeFrage ? activeAntworten.length : 0} tone={activeAntworten.length > 0 ? 'primary' : 'default'} />
      <StatStripItem title={tx('Teams')} value={ranking.length} />
      <StatStripItem title={tx('Fragen noch offen')} value={`${upcoming.length} / ${eveFragen.length}`} />
    </StatStrip>
  ) : undefined;

  const answerText = (f: Fragen, l: typeof LETTERS[number]) => f.fields[`antwort_${l}` as 'antwort_a'];

  const primary = (
    <div className="rounded-xl border bg-card overflow-hidden">
      {evening ? (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b p-4">
            <div className="min-w-0 flex-1">
              <div className="truncate text-lg font-semibold">{evening.fields.titel}</div>
              <div className="text-sm text-muted-foreground">
                {formatDate(evening.fields.datum)} · <span className={status === 'laeuft' ? 'font-medium text-emerald-600' : ''}>{statusWord(status)}</span>
              </div>
            </div>
            {startGo && <Button size="sm" onClick={startGo}><IconPlayerPlay size={16} className="shrink-0" />{tx('Abend starten')}</Button>}
            {endGo && <Button size="sm" variant="outline" onClick={endGo}><IconFlag size={16} className="shrink-0" />{tx('Abend beenden')}</Button>}
            <Button size="sm" variant="ghost" onClick={() => crud.quizabende.openDetail(evening)}>{tx('Details')}</Button>
          </div>
          <div className="p-4 space-y-4">
            {activeFrage ? (
              <>
                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {tx`Aktive Frage ${activeFrage.fields.reihenfolge ?? ''}`}
                </div>
                <button type="button" className="block w-full text-left text-xl font-semibold leading-snug" onClick={() => crud.fragen.openDetail(activeFrage)}>
                  {activeFrage.fields.fragetext}
                </button>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LETTERS.map(l => {
                    const n = dist[l] ?? 0;
                    const pct = activeAntworten.length ? Math.round((n / activeAntworten.length) * 100) : 0;
                    const right = lookupKey(activeFrage.fields.richtige_antwort) === l;
                    return (
                      <div key={l} className="relative overflow-hidden rounded-lg border p-3">
                        <div className="absolute inset-y-0 left-0 bg-primary/10" style={{ width: `${pct}%` }} />
                        <div className="relative flex items-center gap-3">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${right ? 'bg-emerald-100 text-emerald-700' : 'bg-muted'}`}>{l.toUpperCase()}</span>
                          <span className="min-w-0 flex-1 truncate">{answerText(activeFrage, l)}</span>
                          <span className="shrink-0 text-sm font-semibold">{n}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">{tx('Grün markiert: richtige Antwort (nur für dich sichtbar).')}</p>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <IconQuestionMark size={48} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {eveFragen.length === 0 ? tx('Für diesen Abend gibt es noch keine Fragen.') : tx('Gerade ist keine Frage aktiv.')}
                </p>
                {crud.fragen.canWrite && (
                  <Button size="sm" variant="outline" onClick={() => crud.fragen.openCreate({ abend: evening.record_id, reihenfolge: eveFragen.length + 1 })}>
                    <IconPlus size={16} className="shrink-0" />{tx('Frage anlegen')}
                  </Button>
                )}
              </div>
            )}
            <div className="border-t pt-3">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{tx('Link & QR-Code für die Tische')}</div>
              <RecordDoorLink page="quiz-mitmachen" recordId={evening.record_id} qr />
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 p-10 text-center">
          <IconTrophy size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{tx('Noch kein Quizabend — leg den ersten an und schalte Fragen live.')}</p>
          <a href="#/intents/quizabend-anlegen" className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <IconPlus size={16} />{tx('Quizabend anlegen')}
          </a>
        </div>
      )}
    </div>
  );

  const aside = evening ? (
    <>
      <WorkList
        title={tx('Als Nächstes dran')}
        items={upcoming.slice(0, 8).map(f => {
          const go = activateGo(f);
          return {
            id: f.record_id,
            title: `${f.fields.reihenfolge ?? ''}. ${f.fields.fragetext ?? ''}`,
            secondLine: <span className="text-muted-foreground">{tx`Richtig: ${(f.fields.richtige_antwort?.label ?? '—')}`}</span>,
            action: go && status === 'laeuft' ? { label: tx('Aktivieren'), onClick: go } : undefined,
          };
        })}
        onItemClick={id => { const f = fragen.find(x => x.record_id === id); if (f) crud.fragen.openDetail(f); }}
        empty={{
          text: tx('Alle Fragen dieses Abends sind gespielt.'),
          action: crud.fragen.canWrite ? { label: tx('Frage anlegen'), onClick: () => crud.fragen.openCreate({ abend: evening.record_id, reihenfolge: eveFragen.length + 1 }) } : undefined,
        }}
      />
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b p-3 font-semibold"><IconTrophy size={16} className="shrink-0" />{tx('Rangliste')}</div>
        {ranking.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">{tx('Noch keine Antworten von Teams.')}</p>
        ) : (
          <ol className="divide-y">
            {ranking.slice(0, 10).map((r, i) => (
              <li key={`${r.name}|${r.tisch}`} className="flex items-center gap-3 px-3 py-2">
                <span className="w-5 shrink-0 text-sm font-bold text-muted-foreground">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {tischName(r.tisch) ? tx`Tisch ${tischName(r.tisch)}` : tx('ohne Tisch')} · {tx`${r.richtig} von ${r.antworten} richtig`}
                  </div>
                </div>
                <span className="shrink-0 text-sm font-semibold">{r.punkte}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  ) : undefined;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="#/intents/quizabend-anlegen" className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
            <IconPlus size={16} className="shrink-0" />{tx('Quizabend anlegen')}
          </a>
        </div>
      </div>
      {quizabende.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label={appLabel('quizabende')}>
          {[...quizabende]
            .sort((a, b) => (b.fields.datum ?? '').localeCompare(a.fields.datum ?? ''))
            .slice(0, 8)
            .map(q => (
              <Button key={q.record_id} size="sm" variant={q.record_id === eveId ? 'default' : 'outline'} onClick={() => setPickedId(q.record_id)}>
                {q.fields.titel} · {format(new Date(`${q.fields.datum ?? format(clock, 'yyyy-MM-dd')}T00:00`), 'd. MMM', { locale: dateFnsLocale() })}
              </Button>
            ))}
        </div>
      )}
      <DashboardGrid variant="split" hero={hero} kpis={kpis} aside={aside} primary={primary} />
      {crud.surfaces}
    </div>
  );
}
