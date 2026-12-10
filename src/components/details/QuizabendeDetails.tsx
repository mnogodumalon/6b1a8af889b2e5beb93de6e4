import type { Quizabende, Tische, Fragen, AntwortenDerTeams } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface QuizabendeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Quizabende;
  /** 1:N „Tische" (abend): VOLLE Liste — der Block filtert auf diesen Record. */
  tischeList: Tische[];
  /** Zeilen-Klick → overlay.push auf das Tische-Detail (nie der Edit-Dialog). */
  onOpenTische: (record: Tische) => void;
  /** Kontextuelles „+": öffnet den Tische-Dialog mit diesem Record vorgesetzt. */
  onAddTische?: () => void;
  /** 1:N „Fragen" (abend): VOLLE Liste — der Block filtert auf diesen Record. */
  fragenList: Fragen[];
  /** Zeilen-Klick → overlay.push auf das Fragen-Detail (nie der Edit-Dialog). */
  onOpenFragen: (record: Fragen) => void;
  /** Kontextuelles „+": öffnet den Fragen-Dialog mit diesem Record vorgesetzt. */
  onAddFragen?: () => void;
  /** 1:N „Antworten der Teams" (abend): VOLLE Liste — der Block filtert auf diesen Record. */
  antwortenDerTeamsList: AntwortenDerTeams[];
  /** Zeilen-Klick → overlay.push auf das AntwortenDerTeams-Detail (nie der Edit-Dialog). */
  onOpenAntwortenDerTeams: (record: AntwortenDerTeams) => void;
  /** Kontextuelles „+": öffnet den AntwortenDerTeams-Dialog mit diesem Record vorgesetzt. */
  onAddAntwortenDerTeams?: () => void;
}

export function QuizabendeDetails({
  record,
  tischeList,
  onOpenTische,
  onAddTische,
  fragenList,
  onOpenFragen,
  onAddFragen,
  antwortenDerTeamsList,
  onOpenAntwortenDerTeams,
  onAddAntwortenDerTeams,
}: QuizabendeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('quizabende', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('quizabende', 'datum')} value={record.fields.datum} format="date" />
        <RecordField label={fieldLabel('quizabende', 'link_kennung')} value={record.fields.link_kennung} format="text" />
        <RecordField label={fieldLabel('quizabende', 'status')} value={record.fields.status} format="pill" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('tische')}
        items={tischeList.filter(r => extractRecordId(r.fields.abend) === record.record_id)}
        map={r => ({ name: displayNameOf('tische', r.fields as Record<string, unknown>) || appLabel('tische'), meta: undefined })}
        onOpen={onOpenTische}
        onAdd={onAddTische}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('fragen')}
        items={fragenList.filter(r => extractRecordId(r.fields.abend) === record.record_id)}
        map={r => ({ name: displayNameOf('fragen', r.fields as Record<string, unknown>) || appLabel('fragen'), meta: undefined })}
        onOpen={onOpenFragen}
        onAdd={onAddFragen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('antworten_der_teams')}
        items={antwortenDerTeamsList.filter(r => extractRecordId(r.fields.abend) === record.record_id)}
        map={r => ({ name: displayNameOf('antworten_der_teams', r.fields as Record<string, unknown>) || appLabel('antworten_der_teams'), meta: displayPart(r.fields.abgegeben_am) })}
        onOpen={onOpenAntwortenDerTeams}
        onAdd={onAddAntwortenDerTeams}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.QUIZABENDE} recordId={record.record_id} readOnly={!perms.canWrite('quizabende')} />
    </>
  );
}
