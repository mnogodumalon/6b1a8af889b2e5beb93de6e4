import type { Tische, Quizabende, AntwortenDerTeams } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface TischeDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Tische;
  /** N:1-Ziel „Quizabende": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  quizabendeList: Quizabende[];
  /** Klick auf die Quizabende-Relation → overlay.push auf dessen Detail. */
  onOpenQuizabende?: (record: Quizabende) => void;
  /** 1:N „Antworten der Teams" (tisch): VOLLE Liste — der Block filtert auf diesen Record. */
  antwortenDerTeamsList: AntwortenDerTeams[];
  /** Zeilen-Klick → overlay.push auf das AntwortenDerTeams-Detail (nie der Edit-Dialog). */
  onOpenAntwortenDerTeams: (record: AntwortenDerTeams) => void;
  /** Kontextuelles „+": öffnet den AntwortenDerTeams-Dialog mit diesem Record vorgesetzt. */
  onAddAntwortenDerTeams?: () => void;
}

export function TischeDetails({
  record,
  quizabendeList,
  onOpenQuizabende,
  antwortenDerTeamsList,
  onOpenAntwortenDerTeams,
  onAddAntwortenDerTeams,
}: TischeDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const abendTarget = quizabendeList.find(r => r.record_id === extractRecordId(record.fields.abend));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('tische', 'tischnummer')} value={record.fields.tischnummer} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('tische', 'abend')}
          name={abendTarget ? (displayNameOf('quizabende', abendTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[abendTarget?.fields.link_kennung].filter(Boolean).join(' · ') || undefined}
          onClick={abendTarget && onOpenQuizabende ? () => onOpenQuizabende!(abendTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('antworten_der_teams')}
        items={antwortenDerTeamsList.filter(r => extractRecordId(r.fields.tisch) === record.record_id)}
        map={r => ({ name: displayNameOf('antworten_der_teams', r.fields as Record<string, unknown>) || appLabel('antworten_der_teams'), meta: displayPart(r.fields.abgegeben_am) })}
        onOpen={onOpenAntwortenDerTeams}
        onAdd={onAddAntwortenDerTeams}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.TISCHE} recordId={record.record_id} readOnly={!perms.canWrite('tische')} />
    </>
  );
}
