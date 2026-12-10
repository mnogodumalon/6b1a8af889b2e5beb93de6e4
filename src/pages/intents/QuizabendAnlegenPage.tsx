/**
 * Quizabend anlegen — 3-Schritt-Wizard.
 * Steps: 1) Titel, Datum, Link-Kennung → 2) Tische erfassen → 3) Prüfen & anlegen.
 * Reads: —. Writes: quizabende (status=geplant bzw. laeuft), tische (je Tisch ein Datensatz).
 * Composes: IntentWizardShell, Bound, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useQuizabendAnlegenFlow } from '@/lib/journey/flows/QuizabendAnlegen';
import { tx } from '@/i18n';

export default function QuizabendAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useQuizabendAnlegenFlow({
    steps: { titel: 1, datum: 1, link_kennung: 1, tischnummer: 2 },
  });

  return (
    <IntentWizardShell
      title={tx('Quizabend anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege einen neuen Quizabend samt Tischen an.'),
        needs: [tx('Titel und Datum des Abends'), tx('Link-Kennung für den QR-Code'), tx('Die Tischnummern')],
      }}
    >
      <WizardStep label={tx('Abend')} description={tx('Gib dem Abend einen Titel, ein Datum und eine Link-Kennung.')}>
        <div className="space-y-4">
          <Bound form={flow.forms.quizabende} name="titel" />
          <Bound form={flow.forms.quizabende} name="datum" />
          <Bound form={flow.forms.quizabende} name="link_kennung" hint={tx('Kurze Kennung ohne Leerzeichen, z. B. frühlingsquiz')} />
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Tische')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Tische')} description={tx('Erfasse die Tische des Abends — einen nach dem anderen.')}>
        <div className="space-y-4">
          <ListEntries list={flow.lists.tische}>
            <Bound form={flow.forms.tische} name="tischnummer" />
          </ListEntries>
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Der Abend und alle Tische werden angelegt. Mit „Anlegen und starten“ läuft der Abend sofort.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Abend starten'), href: '#/intents/abend-starten' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
