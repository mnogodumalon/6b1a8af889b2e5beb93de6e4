/**
 * Abend starten — 2-Schritt-Wizard.
 * Steps: 1) Geplanten Abend auswählen → 2) Prüfen & starten (status → „Läuft“).
 * Reads: quizabende (titel, datum, link_kennung, status). Writes: quizabende (update status via useAbendStartenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate } from '@/lib/journey';
import { useAbendStartenFlow } from '@/lib/journey/flows/AbendStarten';
import { tx } from '@/i18n';

export default function AbendStartenPage() {
  const [step, setStep] = useState(1);
  const flow = useAbendStartenFlow({
    steps: { quizabende: 1 },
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
      title={tx('Abend starten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Setze einen geplanten Abend auf „Läuft“, damit Teams über den Link teilnehmen können.'),
        needs: [tx('Einen bereits angelegten, geplanten Quizabend')],
      }}
    >
      <WizardStep label={tx('Abend')} heading={tx('Abend auswählen')} description={tx('Welcher geplante Abend soll jetzt losgehen?')}>
        <EntitySelectStep
          {...flow.picks.quizabende.select}
          {...flow.pick('quizabende')}
          searchPlaceholder={tx('Titel des Abends …')}
          emptyText={tx('Es gibt keinen geplanten Abend. Lege zuerst einen Quizabend an.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Stimmt der Abend? Mit dem Start können Teams teilnehmen.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Neuer Status'), value: tx('Läuft') }]}
            confirmLabel={tx('Abend starten')}
            whatHappensNext={tx('Der Abend steht auf „Läuft“ und Teams können über den Link mitmachen.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          title={tx('Der Abend läuft')}
          whatHappensNext={tx('Schalte jetzt die erste Frage aktiv, damit die Teams antworten können.')}
          next={[
            { label: tx('Frage aktiv schalten'), href: '#/intents/frage-aktivieren' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
