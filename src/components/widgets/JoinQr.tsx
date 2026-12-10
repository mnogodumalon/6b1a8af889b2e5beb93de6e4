/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <QuizMitmachenQr recordId={<id of the quizabende record>} size="34vh" />   → #/public/quiz-mitmachen?…=<that record>
 *   <RanglisteQr recordId={<id of the quizabende record>} size="34vh" />   → #/public/rangliste?…=<that record>
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „quiz-mitmachen“ for ONE quizabende record — Teams öffnen den Link ihres Abends und sehen oben den Abend und groß die gerade aktive Frage mit den Antworten A bis D. Sie wählen eine Antwort, wählen ihren Ti */
export function QuizMitmachenQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="quizabende" recordId={recordId} page="quiz-mitmachen" {...qr} />;
}
export function useQuizMitmachenLink(recordId: string | null | undefined) {
  return usePublicPageLink('quizabende', recordId, 'quiz-mitmachen');
}

/** „rangliste“ for ONE quizabende record — Zeigt die Punktetabelle aller Teams dieses Abends: die Antworten der Teams mit Teamname, Tisch und Frage, damit die Punkte je Team ablesbar sind. Erreichbar übe */
export function RanglisteQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="quizabende" recordId={recordId} page="rangliste" {...qr} />;
}
export function useRanglisteLink(recordId: string | null | undefined) {
  return usePublicPageLink('quizabende', recordId, 'rangliste');
}
