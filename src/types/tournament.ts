export type TabId = 'info' | 'table' | 'players' | 'matches' | 'register';

export type MatchStatus = 'LIVE' | 'UPCOMING' | 'DONE';

export type PlayerFilter = 'all' | 'batting' | 'bowling';

export interface Team {
  id: string;
  name: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  nrr: number;
  runsFor: number;
  oversFor: number;
  runsAgainst: number;
  oversAgainst: number;
}

export interface Fixture {
  id: string;
  matchNumber: number;
  teamA: string;
  teamB: string;
  timeSlot: string;
  status: MatchStatus;
  runsA: number;
  oversA: number;
  runsB: number;
  oversB: number;
  winner: string;
  summary: string;
}

export interface Player {
  id: string;
  name: string;
  team: string;
  matches: number;
  runs: number;
  ballsFaced: number;
  wickets: number;
  runsConceded: number;
  oversBowled: number;
  sr: number;
  econ: number;
}

export interface Registration {
  id: string;
  teamName: string;
  captainName: string;
  whatsapp: string;
  squadSize: number;
  createdAt: string;
}

export interface TournamentDoc {
  teams: Team[];
  fixtures: Fixture[];
  players: Player[];
  registrations: Registration[];
}
