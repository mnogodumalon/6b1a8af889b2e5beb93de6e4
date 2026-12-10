import type { EnrichedAntwortenDerTeams, EnrichedFragen, EnrichedTische } from '@/types/enriched';
import type { AntwortenDerTeams, Fragen, Quizabende, Tische } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface TischeMaps {
  quizabendeMap: Map<string, Quizabende>;
}

export function enrichTische(
  tische: Tische[],
  maps: TischeMaps
): EnrichedTische[] {
  return tische.map(r => ({
    ...r,
    abendName: resolveDisplay(r.fields.abend, maps.quizabendeMap, 'titel'),
  }));
}

interface FragenMaps {
  quizabendeMap: Map<string, Quizabende>;
}

export function enrichFragen(
  fragen: Fragen[],
  maps: FragenMaps
): EnrichedFragen[] {
  return fragen.map(r => ({
    ...r,
    abendName: resolveDisplay(r.fields.abend, maps.quizabendeMap, 'titel'),
  }));
}

interface AntwortenDerTeamsMaps {
  quizabendeMap: Map<string, Quizabende>;
  fragenMap: Map<string, Fragen>;
  tischeMap: Map<string, Tische>;
}

export function enrichAntwortenDerTeams(
  antwortenDerTeams: AntwortenDerTeams[],
  maps: AntwortenDerTeamsMaps
): EnrichedAntwortenDerTeams[] {
  return antwortenDerTeams.map(r => ({
    ...r,
    abendName: resolveDisplay(r.fields.abend, maps.quizabendeMap, 'titel'),
    frageName: resolveDisplay(r.fields.frage, maps.fragenMap, 'antwort_a'),
    tischName: resolveDisplay(r.fields.tisch, maps.tischeMap, 'tischnummer'),
  }));
}
