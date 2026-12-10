/**
 * Abend beenden — 2-Schritt-Wizard.
 * Steps: 1) Laufenden Abend auswählen → 2) Prüfen & beenden (status = beendet).
 * Reads: quizabende (titel, datum, status). Writes: quizabende (status, updates the picked record).
 * Composes: IntentWizardShell, EntitySelectStep, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldLookup } from '@/lib/journey';
import { useAbendBeendenFlow } from '@/lib/journey/flows/AbendBeenden';
import { tx } from '@/i18n';

export default function AbendBeendenPage() {
  const [step, setStep] = useState(1);
  const flow = useAbendBeendenFlow({
    steps: { quizabende: 1 },
    where: { quizabende: r => fieldLookup(r, 'status')?.key === 'laeuft' },
    items: {
      quizabende: r => {
        const datum = fieldDate(r, 'datum');
        return {
          id: r.id,
          title: fieldText(r, 'titel'),
          subtitle: datum ? format(parseISO(datum), 'dd.MM.yyyy') : undefined,
        };
      },
    },
  });

  return (
    <IntentWizardShell
      title={tx('Abend beenden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Setze einen laufenden Abend auf „Beendet“, damit keine Antworten mehr zählen.'),
        needs: [tx('Den Abend, der gerade läuft')],
      }}
    >
      <WizardStep label={tx('Abend')} description={tx('Welcher laufende Abend soll beendet werden?')}>
        <EntitySelectStep
          {...flow.picks.quizabende.select}
          {...flow.pick('quizabende')}
          searchPlaceholder={tx('Titel des Abends …')}
          emptyText={tx('Gerade läuft kein Abend. Starte zuerst einen Abend.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status_neu', label: tx('Neuer Status'), value: tx('Beendet') }]}
            confirmLabel={tx('Abend beenden')}
            whatHappensNext={tx('Ab sofort zählen keine Antworten der Teams mehr für diesen Abend.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          whatHappensNext={tx('Der Abend ist beendet. Antworten der Teams werden nicht mehr gewertet.')}
          next={[
            { label: tx('Quizabend anlegen'), href: '#/intents/quizabend-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
