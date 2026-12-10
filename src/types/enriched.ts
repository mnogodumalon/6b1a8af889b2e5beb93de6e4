import type { AntwortenDerTeams, Fragen, Tische } from './app';

export type EnrichedTische = Tische & {
  abendName: string;
};

export type EnrichedFragen = Fragen & {
  abendName: string;
};

export type EnrichedAntwortenDerTeams = AntwortenDerTeams & {
  abendName: string;
  frageName: string;
  tischName: string;
};
