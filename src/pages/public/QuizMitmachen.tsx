import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '@/components/PublicShell';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { Button } from '@/components/ui/button';
import { fieldText, fieldNumber, fieldRef, freshFlag, freshRef, useVisitorKey } from '@/lib/journey';
import { useQuizMitmachenPage, type QuizMitmachenPage } from '@/lib/journey/pages/QuizMitmachen';
import { tx } from '@/i18n';

const LETTERS = ['a', 'b', 'c', 'd'] as const;

export default function QuizMitmachen() {
  const pageRef = useRef<QuizMitmachenPage | null>(null);

  const page = useQuizMitmachenPage({
    check: async ctx => {
      const form = pageRef.current?.forms.antworten_der_teams;
      const frageId = form?.get('frage') as string | undefined;
      const tischId = form?.get('tisch') as string | undefined;
      const linked = pageRef.current?.linkedId ?? null;
      if (frageId) {
        const aktiv = await freshFlag(ctx.port, 'fragen', frageId, 'aktiv');
        if (aktiv === false) return tx('Diese Frage ist nicht mehr aktiv. Die Antwort zählt nicht.');
      }
      if (tischId && linked) {
        const abend = await freshRef(ctx.port, 'tische', tischId, 'abend');
        if (abend !== null && abend !== linked) return tx('Diesen Tisch gibt es an diesem Abend nicht.');
      }
      return null;
    },
  });
  pageRef.current = page;
  const code = useVisitorKey();

  const linked = page.linkedId;
  const abend = page.lists.quizabende.records.find(r => r.id === linked) ?? page.lists.quizabende.records[0];
  const aktive = page.lists.fragen.records
    .slice()
    .sort((a, b) => (fieldNumber(a, 'reihenfolge') ?? 0) - (fieldNumber(b, 'reihenfolge') ?? 0))[0];
  const aktiveId = aktive?.id;
  const aktiveText = aktive ? fieldText(aktive, 'fragetext') : '';

  const form = page.forms.antworten_der_teams;
  useEffect(() => {
    if (aktiveId) form.prefill('frage', aktiveId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktiveId]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') return <PublicShell unavailable />;
  if (page.state === 'missing-link') {
    return (
      <PublicShell title={page.title}>
        <p className="text-sm text-muted-foreground">
          {tx('Dieser Link ist unvollständig. Scanne bitte den QR-Code deines Abends noch einmal.')}
        </p>
      </PublicShell>
    );
  }

  const abendTitel = abend ? fieldText(abend, 'titel') : '';
  const abendDatum = abend ? fieldText(abend, 'datum') : '';

  if (page.state === 'sent') {
    const search = window.location.hash.split('?')[1];
    const rangliste = `/public/rangliste${search ? `?${search}` : ''}`;
    return (
      <PublicShell title={page.title} eyebrow={abendTitel || undefined}>
        <div data-journey-success="" className="space-y-5">
          <h2 className="text-xl font-semibold">{tx('Antwort ist angekommen!')}</h2>
          <div className="rounded-xl border bg-muted/40 p-4 text-center">
            <p className="text-sm text-muted-foreground">{tx('Dein Teamcode zum Abholen des Preises')}</p>
            <p className="mt-1 break-all text-3xl font-bold tracking-widest">{code}</p>
          </div>
          {page.sent && (
            <dl className="space-y-1 text-sm">
              {page.sent.sent.map(row => (
                <div key={row.key} className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link to={rangliste}>{tx('Zur Rangliste')}</Link>
            </Button>
            <Button type="button" variant="outline" className="min-h-11" data-journey-again="" onClick={page.another}>
              {tx('Noch ein Team')}
            </Button>
          </div>
        </div>
      </PublicShell>
    );
  }

  const answerChoice = form.choice('gewaehlte_antwort');
  const answerOptions = LETTERS.map(l => ({
    key: l,
    label: `${l.toUpperCase()} · ${aktive ? fieldText(aktive, `antwort_${l}`) : ''}`,
  }));
  const tischPick = page.pick('antworten_der_teams', 'tisch');
  const tischOptions = tischPick?.options ?? [];

  return (
    <PublicShell title={page.title} eyebrow={abendTitel || undefined} description={abendDatum || undefined}>
      {!aktive ? (
        <p className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          {tx('Gerade ist keine Frage aktiv. Warte, bis der Quizmaster die nächste Frage freigibt.')}
        </p>
      ) : (
        <form
          className="space-y-6"
          onSubmit={e => {
            e.preventDefault();
            void page.send();
          }}
        >
          <div className="rounded-xl border bg-primary/5 p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{tx('Aktuelle Frage')}</p>
            <p className="mt-1 text-2xl font-bold leading-snug">{aktiveText}</p>
          </div>

          <Field form={form} name="gewaehlte_antwort">
            <ChoiceGroup {...answerChoice} options={answerOptions} />
          </Field>

          {tischPick && (
            <Field form={form} name="tisch">
              <ChoiceGroup {...tischPick} options={tischOptions} />
            </Field>
          )}

          <Bound form={form} name="teamname" />

          {page.submit.error && <p className="text-sm text-destructive">{String(page.submit.error)}</p>}

          <Button type="submit" size="lg" className="min-h-11 w-full">
            {tx('Antwort abgeben')}
          </Button>
        </form>
      )}
    </PublicShell>
  );
}
