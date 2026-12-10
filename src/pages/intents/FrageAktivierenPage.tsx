/**
 * Frage aktiv schalten — 3-Schritt-Wizard.
 * Steps: 1) Laufenden Abend auswählen → 2) Eine Frage dieses Abends auswählen → 3) Prüfen & aktiv schalten.
 * Reads: quizabende (laufende Abende), fragen. Writes: fragen (aktiv = true, updateFragenEntry via Flow-Hook).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconCalendarEvent } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useLiveList, fieldText, fieldDate, fieldLookup, fieldNumber, fieldRef } from '@/lib/journey';
import { useFrageAktivierenFlow } from '@/lib/journey/flows/FrageAktivieren';
import { tx } from '@/i18n';

export default function FrageAktivierenPage() {
  const [step, setStep] = useState(1);
  const [abendId, setAbendId] = useState<string | null>(null);

  const flow = useFrageAktivierenFlow({
    steps: { fragen: 2 },
    where: { fragen: r => abendId !== null && fieldRef(r, 'abend') === abendId },
    items: {
      fragen: r => ({
        id: r.id,
        title: tx`Frage ${fieldNumber(r, 'reihenfolge') ?? '?'}: ${fieldText(r, 'fragetext')}`,
        subtitle: tx`${fieldNumber(r, 'punkte') ?? 0} Punkte`,
        status: r.fields.aktiv === true ? tx('Aktiv') : undefined,
      }),
    },
  });

  const abende = useLiveList(flow.port, 'quizabende', { intervalMs: 0 });
  const laufende = abende.records.filter(a => fieldLookup(a, 'status')?.key === 'laeuft');

  const restartToStart = () => {
    setAbendId(null);
    setStep(1);
  };

  return (
    <IntentWizardShell
      title={tx('Frage aktiv schalten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{ description: tx('Wähle die Frage, die jetzt gestellt wird, und schalte sie aktiv.'), needs: [tx('Einen laufenden Quizabend')] }}
    >
      <WizardStep label={tx('Abend')} description={tx('Für welchen laufenden Abend soll eine Frage aktiv werden?')}>
        <div className="space-y-3">
          {abende.loading && !abende.loaded && <p className="text-sm text-muted-foreground">{tx('Abende werden geladen …')}</p>}
          {abende.loaded && laufende.length === 0 && (
            <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground space-y-2">
              <p>{tx('Gerade läuft kein Abend. Starte zuerst einen Abend.')}</p>
              <a href="#/intents/abend-starten" className="font-medium text-primary underline">{tx('Abend starten')}</a>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {laufende.map(a => {
              const datum = fieldDate(a, 'datum');
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setAbendId(a.id); setStep(2); }}
                  className={`min-w-0 overflow-hidden rounded-2xl border p-4 text-left transition-colors hover:bg-muted flex items-center gap-3 ${abendId === a.id ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}
                >
                  <IconCalendarEvent size={24} className="shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{fieldText(a, 'titel')}</span>
                    {datum && <span className="block truncate text-sm text-muted-foreground">{format(parseISO(datum), 'dd.MM.yyyy')}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </WizardStep>

      <WizardStep label={tx('Frage')} description={tx('Welche Frage wird jetzt gestellt?')} needs={[]}>
        {abendId ? (
          <EntitySelectStep
            {...flow.picks.fragen.select}
            {...flow.pick('fragen')}
            searchPlaceholder={tx('Frage suchen …')}
            emptyText={tx('Zu diesem Abend gibt es noch keine Fragen.')}
          />
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht zuerst die Auswahl eines Abends.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Frage erscheint sofort auf den Handys der Teams.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Nächste Frage aktivieren'), onClick: restartToStart },
            { label: tx('Abend beenden'), href: '#/intents/abend-beenden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
