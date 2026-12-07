import { Fixture, Player, Team } from '../types/tournament';

/**
 * Converts cricket overs notation (e.g., 4.3 = 4 overs and 3 balls)
 * into decimal overs (4.5) for accurate NRR and Economy calculation.
 */
export function oversToDecimal(overs: number): number {
  if (!Number.isFinite(overs) || overs <= 0) return 0;
  const wholeOvers = Math.floor(overs);
  const rawBalls = Math.round((overs - wholeOvers) * 10);
  const clampedBalls = Math.min(Math.max(rawBalls, 0), 5);
  return wholeOvers + clampedBalls / 6;
}

/**
 * Converts cricket overs notation into total legal deliveries.
 */
export function oversToBalls(overs: number): number {
  if (!Number.isFinite(overs) || overs <= 0) return 0;
  const wholeOvers = Math.floor(overs);
  const rawBalls = Math.round((overs - wholeOvers) * 10);
  const clampedBalls = Math.min(Math.max(rawBalls, 0), 5);
  return wholeOvers * 6 + clampedBalls;
}

/**
 * Adds two cricket overs values properly (e.g., 1.4 + 1.3 = 3.1).
 */
export function addCricketOvers(currentOvers: number, addedOvers: number): number {
  const totalBalls = oversToBalls(currentOvers) + oversToBalls(addedOvers);
  const wholeOvers = Math.floor(totalBalls / 6);
  const remainingBalls = totalBalls % 6;
  return Number(`${wholeOvers}.${remainingBalls}`);
}

export function calculateStrikeRate(runs: number, ballsFaced: number): number {
  if (!ballsFaced || ballsFaced <= 0) return 0;
  return Number(((runs / ballsFaced) * 100).toFixed(1));
}

export function calculateEconomy(runsConceded: number, oversBowled: number): number {
  const decimalOvers = oversToDecimal(oversBowled);
  if (!decimalOvers || decimalOvers <= 0) return 0;
  return Number((runsConceded / decimalOvers).toFixed(2));
}

export function calculateMvpPoints(player: Pick<Player, 'runs' | 'wickets'>): number {
  return player.runs + player.wickets * 20;
}

export function formatNrr(nrr: number): string {
  const safe = Number.isFinite(nrr) ? nrr : 0;
  if (safe > 0) return `+${safe.toFixed(2)}`;
  return safe.toFixed(2);
}

const BASE_TEAMS: Pick<Team, 'id' | 'name'>[] = [
  { id: 'sunny-xi', name: 'Sunny XI' },
  { id: 'gorai-strikers', name: 'Gorai Strikers' },
  { id: 'borivali-blasters', name: 'Borivali Blasters' },
  { id: 'kandivali-kings', name: 'Kandivali Kings' },
  { id: 'malad-mavericks', name: 'Malad Mavericks' },
  { id: 'dahisar-daredevils', name: 'Dahisar Daredevils' },
  { id: 'charkop-champs', name: 'Charkop Champs' },
  { id: 'poisar-panthers', name: 'Poisar Panthers' },
];

export const DEFAULT_FIXTURES: Fixture[] = [
  {
    id: 'match-1',
    matchNumber: 1,
    teamA: 'Sunny XI',
    teamB: 'Gorai Strikers',
    timeSlot: '08:30 AM',
    status: 'DONE',
    runsA: 64,
    oversA: 5.0,
    runsB: 52,
    oversB: 5.0,
    winner: 'Sunny XI',
    summary: 'Sunny XI won by 12 runs • 64 (5.0) vs 52 (5.0)',
  },
  {
    id: 'match-2',
    matchNumber: 2,
    teamA: 'Borivali Blasters',
    teamB: 'Kandivali Kings',
    timeSlot: '09:30 AM',
    status: 'DONE',
    runsA: 58,
    oversA: 5.0,
    runsB: 59,
    oversB: 4.3,
    winner: 'Kandivali Kings',
    summary: 'Kandivali Kings won • 59 (4.3) vs 58 (5.0)',
  },
  {
    id: 'match-3',
    matchNumber: 3,
    teamA: 'Malad Mavericks',
    teamB: 'Dahisar Daredevils',
    timeSlot: '10:30 AM',
    status: 'LIVE',
    runsA: 42,
    oversA: 3.2,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: 'Malad Mavericks 42/1 (3.2 ov) • 1st Innings',
  },
  {
    id: 'match-4',
    matchNumber: 4,
    teamA: 'Charkop Champs',
    teamB: 'Poisar Panthers',
    timeSlot: '11:30 AM',
    status: 'UPCOMING',
    runsA: 0,
    oversA: 0,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: '5 overs per side • Pepsi Ground',
  },
  {
    id: 'match-5',
    matchNumber: 5,
    teamA: 'Sunny XI',
    teamB: 'Kandivali Kings',
    timeSlot: '12:30 PM',
    status: 'UPCOMING',
    runsA: 0,
    oversA: 0,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: '5 overs per side • Pepsi Ground',
  },
  {
    id: 'match-6',
    matchNumber: 6,
    teamA: 'Gorai Strikers',
    teamB: 'Borivali Blasters',
    timeSlot: '01:30 PM',
    status: 'UPCOMING',
    runsA: 0,
    oversA: 0,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: '5 overs per side • Pepsi Ground',
  },
  {
    id: 'match-7',
    matchNumber: 7,
    teamA: 'Malad Mavericks',
    teamB: 'Charkop Champs',
    timeSlot: '02:30 PM',
    status: 'UPCOMING',
    runsA: 0,
    oversA: 0,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: '5 overs per side • Pepsi Ground',
  },
  {
    id: 'match-8',
    matchNumber: 8,
    teamA: 'Dahisar Daredevils',
    teamB: 'Poisar Panthers',
    timeSlot: '03:30 PM',
    status: 'UPCOMING',
    runsA: 0,
    oversA: 0,
    runsB: 0,
    oversB: 0,
    winner: '',
    summary: '5 overs per side • Pepsi Ground',
  },
];

/**
 * Recomputes all team standings (P, W, L, Pts, NRR) cleanly from completed fixtures.
 * Idempotent: editing an already-completed match never double-counts stats.
 */
export function recomputeStandings(existingTeams: Team[], fixtures: Fixture[]): Team[] {
  const sourceTeams =
    existingTeams.length > 0
      ? existingTeams.map((t) => ({ id: t.id, name: t.name }))
      : BASE_TEAMS;

  const teamMap = new Map<
    string,
    {
      id: string;
      name: string;
      played: number;
      won: number;
      lost: number;
      points: number;
      runsFor: number;
      oversForDec: number;
      runsAgainst: number;
      oversAgainstDec: number;
    }
  >();

  for (const base of sourceTeams) {
    teamMap.set(base.name, {
      id: base.id,
      name: base.name,
      played: 0,
      won: 0,
      lost: 0,
      points: 0,
      runsFor: 0,
      oversForDec: 0,
      runsAgainst: 0,
      oversAgainstDec: 0,
    });
  }

  for (const match of fixtures) {
    if (match.status !== 'DONE') continue;

    const teamA = teamMap.get(match.teamA);
    const teamB = teamMap.get(match.teamB);
    if (!teamA || !teamB) continue;

    const oversADec = oversToDecimal(match.oversA);
    const oversBDec = oversToDecimal(match.oversB);

    teamA.played += 1;
    teamB.played += 1;

    if (match.winner === match.teamA) {
      teamA.won += 1;
      teamA.points += 2;
      teamB.lost += 1;
    } else if (match.winner === match.teamB) {
      teamB.won += 1;
      teamB.points += 2;
      teamA.lost += 1;
    }

    teamA.runsFor += match.runsA;
    teamA.oversForDec += oversADec;
    teamA.runsAgainst += match.runsB;
    teamA.oversAgainstDec += oversBDec;

    teamB.runsFor += match.runsB;
    teamB.oversForDec += oversBDec;
    teamB.runsAgainst += match.runsA;
    teamB.oversAgainstDec += oversADec;
  }

  return Array.from(teamMap.values()).map((t) => {
    const runRateFor = t.oversForDec > 0 ? t.runsFor / t.oversForDec : 0;
    const runRateAgainst = t.oversAgainstDec > 0 ? t.runsAgainst / t.oversAgainstDec : 0;
    const nrr =
      t.oversForDec > 0 && t.oversAgainstDec > 0
        ? Number((runRateFor - runRateAgainst).toFixed(2))
        : 0;

    return {
      id: t.id,
      name: t.name,
      played: t.played,
      won: t.won,
      lost: t.lost,
      points: t.points,
      nrr,
      runsFor: t.runsFor,
      oversFor: Number(t.oversForDec.toFixed(2)),
      runsAgainst: t.runsAgainst,
      oversAgainst: Number(t.oversAgainstDec.toFixed(2)),
    };
  });
}

export const DEFAULT_TEAMS: Team[] = recomputeStandings([], DEFAULT_FIXTURES);

export const DEFAULT_PLAYERS: Player[] = [
  {
    id: 'p-rohan-sawant',
    name: 'Rohan Sawant',
    team: 'Sunny XI',
    matches: 1,
    runs: 36,
    ballsFaced: 14,
    wickets: 0,
    runsConceded: 0,
    oversBowled: 0,
    sr: calculateStrikeRate(36, 14),
    econ: 0,
  },
  {
    id: 'p-nilesh-parab',
    name: 'Nilesh Parab',
    team: 'Gorai Strikers',
    matches: 1,
    runs: 30,
    ballsFaced: 12,
    wickets: 2,
    runsConceded: 11,
    oversBowled: 2.0,
    sr: calculateStrikeRate(30, 12),
    econ: calculateEconomy(11, 2.0),
  },
  {
    id: 'p-omkar-rane',
    name: 'Omkar Rane',
    team: 'Sunny XI',
    matches: 1,
    runs: 6,
    ballsFaced: 4,
    wickets: 3,
    runsConceded: 9,
    oversBowled: 2.0,
    sr: calculateStrikeRate(6, 4),
    econ: calculateEconomy(9, 2.0),
  },
  {
    id: 'p-siddhesh-patil',
    name: 'Siddhesh Patil',
    team: 'Kandivali Kings',
    matches: 1,
    runs: 32,
    ballsFaced: 13,
    wickets: 0,
    runsConceded: 0,
    oversBowled: 0,
    sr: calculateStrikeRate(32, 13),
    econ: 0,
  },
  {
    id: 'p-prathamesh-kadam',
    name: 'Prathamesh Kadam',
    team: 'Borivali Blasters',
    matches: 1,
    runs: 28,
    ballsFaced: 14,
    wickets: 1,
    runsConceded: 12,
    oversBowled: 1.0,
    sr: calculateStrikeRate(28, 14),
    econ: calculateEconomy(12, 1.0),
  },
  {
    id: 'p-shubham-mhatre',
    name: 'Shubham Mhatre',
    team: 'Malad Mavericks',
    matches: 1,
    runs: 26,
    ballsFaced: 11,
    wickets: 0,
    runsConceded: 0,
    oversBowled: 0,
    sr: calculateStrikeRate(26, 11),
    econ: 0,
  },
  {
    id: 'p-vicky-gawas',
    name: 'Vicky Gawas',
    team: 'Dahisar Daredevils',
    matches: 1,
    runs: 0,
    ballsFaced: 0,
    wickets: 1,
    runsConceded: 11,
    oversBowled: 1.2,
    sr: 0,
    econ: calculateEconomy(11, 1.2),
  },
  {
    id: 'p-sagar-koli',
    name: 'Sagar Koli',
    team: 'Charkop Champs',
    matches: 0,
    runs: 0,
    ballsFaced: 0,
    wickets: 0,
    runsConceded: 0,
    oversBowled: 0,
    sr: 0,
    econ: 0,
  },
];
