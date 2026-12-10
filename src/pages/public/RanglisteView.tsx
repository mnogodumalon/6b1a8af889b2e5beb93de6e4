import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { PublicShell } from '@/components/PublicShell';
import { useRanglistePage } from '@/lib/journey/pages/Rangliste';

export default function RanglisteView() {
  const page = useRanglistePage();

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11 min-w-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }

  const abend = page.list.records[0];
  const abendTitle = abend ? page.list.text(abend, 'titel') : '';
  const abendDatum = abend ? page.list.text(abend, 'datum') : '';

  const list = page.lists.antworten_der_teams;
  const records = list?.records ?? [];

  // Teams of this evening: one entry per team name, counted by their answers
  const teams = new Map<string, { name: string; tisch: string; count: number }>();
  for (const r of records) {
    const name = list.text(r, 'teamname') || '—';
    const key = name.trim().toLowerCase();
    const cur = teams.get(key);
    if (cur) cur.count += 1;
    else teams.set(key, { name, tisch: list.text(r, 'tisch'), count: 1 });
  }
  const ranking = [...teams.entries()].sort((a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name));
  const sorted = [...records].sort((a, b) =>
    (list.text(a, 'teamname') || '').localeCompare(list.text(b, 'teamname') || ''));

  return (
    <PublicShell title={page.heading} description={tx('Hier siehst du den Abend, zu dem die Rangliste gehört.')}
      eyebrow={tx('Quizabend im Vereinsheim')} head="invitation" wide>
      <div className="flex flex-col gap-5">
        {abendTitle ? (
          <p className="text-lg font-semibold leading-snug">
            {abendTitle}{abendDatum ? <span className="font-normal text-muted-foreground"> · {abendDatum}</span> : null}
          </p>
        ) : null}

        <div data-display="antworten_der_teams" className="flex flex-col gap-5">
          {!list || !list.loaded ? (
            <p className="text-sm text-muted-foreground" aria-live="polite">{list?.error ? tx('Die Seite konnte gerade nicht geladen werden.') : '…'}</p>
          ) : records.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-list-empty="">
              {tx('Gerade läuft kein Quizabend. Schau später noch einmal vorbei.')}
            </p>
          ) : (
            <>
              <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {ranking.map(([key, t], i) => (
                  <li key={key} className="flex items-center gap-3 p-3 sm:p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{t.name}</p>
                      {t.tisch ? <p className="truncate text-sm text-muted-foreground">{tx('Tisch')} {t.tisch}</p> : null}
                    </div>
                    <span className="shrink-0 text-sm font-medium">{tx`${t.count} Antworten`}</span>
                  </li>
                ))}
              </ol>

              <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {sorted.map(r => (
                  <li key={r.id} data-display-row={r.id} className="p-3 sm:p-4">
                    <p className="font-semibold leading-snug">{list.text(r, 'teamname') || '—'}</p>
                    <dl className="mt-1 flex flex-col gap-0.5 text-sm">
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="text-muted-foreground">{tx('Tisch')}</dt>
                        <dd>{list.text(r, 'tisch') || '—'}</dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="text-muted-foreground">{tx('Frage')}</dt>
                        <dd className="min-w-0">{list.text(r, 'frage') || '—'}</dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="text-muted-foreground">{tx('Deine Antwort')}</dt>
                        <dd>{list.text(r, 'gewaehlte_antwort') || '—'}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
