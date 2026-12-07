/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import {
  Award,
  Calendar,
  Check,
  ClipboardList,
  Copy,
  ExternalLink,
  Info,
  Lock,
  MapPin,
  MessageCircle,
  Table2,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import AdminModal from './components/AdminModal';
import {
  DEFAULT_FIXTURES,
  DEFAULT_PLAYERS,
  DEFAULT_TEAMS,
  calculateMvpPoints,
  formatNrr,
} from './data/defaults';
import {
  Fixture,
  Player,
  PlayerFilter,
  Registration,
  TabId,
  Team,
  TournamentDoc,
} from './types/tournament';

const TOURNAMENT_CONFIG = {
  tournamentId: 'sunny-gaware-memorial-2026',
  name: 'Sunny Gaware Memorial Trophy 2026',
  subtitle: 'In Loving Memory of Late. Sunny Gaware',
  organizer: 'Organized by Sunny XI',
  format: 'Overarm Tennis Ball Cricket Tournament',
  dates: '13/12/2026',
  venueName: 'Chhatrapati Shivaji Maharaj Kridangan (Pepsi Ground), Gorai 2, Borivali West',
  googleMapsUrl:
    'https://maps.google.com/?q=Chhatrapati+Shivaji+Maharaj+Kridangan+Pepsi+Ground+Gorai+2+Borivali+West',
  entryFee: '₹11,000',
  firstPrize: '₹50,000 + Trophy',
  secondPrize: '₹25,000 + Trophy',
  individualAwards: ['Man of the Series', 'Best Batsman', 'Best Bowler'],
  totalTeams: 8,
  organizerPhone: '919876543210',
  upiId: 'sunnyxi@upi',
  rules: [
    '1. Tournament will have 8 teams.',
    '2. Each match will be 5 overs.',
    '3. Throw bowling is not allowed. If done, 5-run penalty + bowler will be banned.',
    "4. Umpire's decision is final. Any argument may lead to team suspension.",
    '5. The chasing team must complete the target score.',
    '6. The committee reserves the right to make any changes in the tournament.',
  ],
};

const firebaseConfig = {
  apiKey: 'AIzaSyCPJ-udEGGP-0FwBk1lb_QpNrCfmHeD1F4',
  authDomain: 'turf-beff6.firebaseapp.com',
  projectId: 'turf-beff6',
  storageBucket: 'turf-beff6.firebasestorage.app',
  messagingSenderId: '37991086698',
  appId: '1:37991086698:web:c6afd373c7fd18471be813',
  measurementId: 'G-MX4K6PHGVQ',
};

const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('info');
  const [teams, setTeams] = useState<Team[]>(DEFAULT_TEAMS);
  const [fixtures, setFixtures] = useState<Fixture[]>(DEFAULT_FIXTURES);
  const [players, setPlayers] = useState<Player[]>(DEFAULT_PLAYERS);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>('all');
  const [adminOpen, setAdminOpen] = useState(false);

  // Register tab state
  const [teamName, setTeamName] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [squadSize, setSquadSize] = useState('11');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regError, setRegError] = useState('');
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState('');

  // Firestore real-time sync with automatic initial seed
  useEffect(() => {
    const tournamentRef = doc(db, 'tournaments', TOURNAMENT_CONFIG.tournamentId);

    const unsubscribe = onSnapshot(
      tournamentRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          const initialPayload: TournamentDoc = {
            teams: DEFAULT_TEAMS,
            fixtures: DEFAULT_FIXTURES,
            players: DEFAULT_PLAYERS,
            registrations: [],
          };
          setDoc(tournamentRef, initialPayload, { merge: true }).catch(() => {
            // Keep default local state if write is unavailable
          });
          return;
        }

        const data = snapshot.data() as Partial<TournamentDoc>;
        if (Array.isArray(data.teams) && data.teams.length > 0) {
          setTeams(data.teams);
        }
        if (Array.isArray(data.fixtures) && data.fixtures.length > 0) {
          setFixtures(data.fixtures);
        }
        if (Array.isArray(data.players) && data.players.length > 0) {
          setPlayers(data.players);
        }
        if (Array.isArray(data.registrations)) {
          setRegistrations(data.registrations);
        }
      },
      () => {
        // Retain local seeded state if listener cannot connect
      }
    );

    return () => unsubscribe();
  }, []);

  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.nrr !== a.nrr) return b.nrr - a.nrr;
      return b.won - a.won;
    });
  }, [teams]);

  const awardLeaders = useMemo(() => {
    if (players.length === 0) {
      return { bestBatsman: null, bestBowler: null, mvp: null };
    }

    const bestBatsman = [...players].sort((a, b) => {
      if (b.runs !== a.runs) return b.runs - a.runs;
      return b.sr - a.sr;
    })[0];

    const bestBowler = [...players].sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      const aEcon = a.oversBowled > 0 ? a.econ : Number.POSITIVE_INFINITY;
      const bEcon = b.oversBowled > 0 ? b.econ : Number.POSITIVE_INFINITY;
      return aEcon - bEcon;
    })[0];

    const mvp = [...players].sort((a, b) => {
      const mvpDiff = calculateMvpPoints(b) - calculateMvpPoints(a);
      if (mvpDiff !== 0) return mvpDiff;
      return b.runs - a.runs;
    })[0];

    return { bestBatsman, bestBowler, mvp };
  }, [players]);

  const filteredPlayers = useMemo(() => {
    const list = [...players];
    if (playerFilter === 'batting') {
      return list.sort((a, b) => {
        if (b.runs !== a.runs) return b.runs - a.runs;
        return b.sr - a.sr;
      });
    }
    if (playerFilter === 'bowling') {
      return list.sort((a, b) => {
        if (b.wickets !== a.wickets) return b.wickets - a.wickets;
        const aEcon = a.oversBowled > 0 ? a.econ : Number.POSITIVE_INFINITY;
        const bEcon = b.oversBowled > 0 ? b.econ : Number.POSITIVE_INFINITY;
        return aEcon - bEcon;
      });
    }
    return list.sort((a, b) => calculateMvpPoints(b) - calculateMvpPoints(a));
  }, [players, playerFilter]);

  const handleSaveMatchResult = async (
    updatedFixtures: Fixture[],
    updatedTeams: Team[]
  ) => {
    setFixtures(updatedFixtures);
    setTeams(updatedTeams);
    const tournamentRef = doc(db, 'tournaments', TOURNAMENT_CONFIG.tournamentId);
    await setDoc(
      tournamentRef,
      { fixtures: updatedFixtures, teams: updatedTeams },
      { merge: true }
    );
  };

  const handleSavePlayers = async (updatedPlayers: Player[]) => {
    setPlayers(updatedPlayers);
    const tournamentRef = doc(db, 'tournaments', TOURNAMENT_CONFIG.tournamentId);
    await setDoc(tournamentRef, { players: updatedPlayers }, { merge: true });
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(TOURNAMENT_CONFIG.upiId);
    } catch {
      const input = document.createElement('input');
      input.value = TOURNAMENT_CONFIG.upiId;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTeam = teamName.trim();
    const cleanCaptain = captainName.trim();
    const cleanPhone = whatsappNumber.trim();
    const parsedSquad = Math.max(1, parseInt(squadSize, 10) || 11);

    if (!cleanTeam || !cleanCaptain || !cleanPhone) {
      setRegError('Please fill in Team Name, Captain Name, and WhatsApp Number.');
      return;
    }

    setRegError('');
    setSubmittingReg(true);

    const newRegistration: Registration = {
      id: `reg-${Date.now()}`,
      teamName: cleanTeam,
      captainName: cleanCaptain,
      whatsapp: cleanPhone,
      squadSize: parsedSquad,
      createdAt: new Date().toISOString(),
    };

    const updatedRegistrations = [...registrations, newRegistration];
    setRegistrations(updatedRegistrations);

    const messageText = [
      `*${TOURNAMENT_CONFIG.name} — Team Registration*`,
      `Team Name: ${cleanTeam}`,
      `Captain: ${cleanCaptain}`,
      `WhatsApp: ${cleanPhone}`,
      `Squad Size: ${parsedSquad}`,
      `Entry Fee: ${TOURNAMENT_CONFIG.entryFee} (UPI: ${TOURNAMENT_CONFIG.upiId})`,
    ].join('\n');

    const waUrl = `https://wa.me/${TOURNAMENT_CONFIG.organizerPhone}?text=${encodeURIComponent(
      messageText
    )}`;
    setLastWhatsappUrl(waUrl);

    try {
      const tournamentRef = doc(db, 'tournaments', TOURNAMENT_CONFIG.tournamentId);
      await setDoc(
        tournamentRef,
        { registrations: updatedRegistrations },
        { merge: true }
      );
    } catch {
      // Keep local registration even if Firestore sync is temporarily offline
    } finally {
      setSubmittingReg(false);
    }

    // Trigger external WhatsApp link via anchor element
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTeamName('');
    setCaptainName('');
    setWhatsappNumber('');
    setSquadSize('11');
  };

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'info', label: 'Info', icon: Info },
    { id: 'table', label: 'Table', icon: Table2 },
    { id: 'players', label: 'Players', icon: Users },
    { id: 'matches', label: 'Matches', icon: Calendar },
    { id: 'register', label: 'Register', icon: UserPlus },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="w-full max-w-md mx-auto min-h-screen flex flex-col bg-zinc-950 relative">
        {/* Compact Sticky Top Bar */}
        <header className="sticky top-0 z-30 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 px-4 py-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <h1 className="text-[15px] font-extrabold tracking-tight text-zinc-100 leading-snug truncate">
                {TOURNAMENT_CONFIG.name}
              </h1>
              <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                {TOURNAMENT_CONFIG.subtitle} • {TOURNAMENT_CONFIG.organizer}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wide whitespace-nowrap">
                {TOURNAMENT_CONFIG.totalTeams} TEAMS
              </span>
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                aria-label="Admin Access"
                className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-100 flex items-center justify-center transition-colors shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Active Tab Content */}
        <main className="flex-1 px-4 pt-4 pb-24 space-y-4">
          {/* TAB 1: INFO */}
          {activeTab === 'info' && (
            <>
              {/* Format & Memorial Header Card */}
              <section className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <p className="text-xs font-medium text-amber-400 leading-relaxed">
                  {TOURNAMENT_CONFIG.subtitle} • {TOURNAMENT_CONFIG.organizer}
                </p>
                <h2 className="text-lg font-extrabold text-zinc-100 tracking-tight leading-snug">
                  {TOURNAMENT_CONFIG.format}
                </h2>
              </section>

              {/* 3-Column Prize & Fee Strip */}
              <section className="grid grid-cols-3 gap-2.5">
                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-500">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-semibold">1st Prize</span>
                  </div>
                  <p className="text-xs font-extrabold text-zinc-100 leading-snug">
                    {TOURNAMENT_CONFIG.firstPrize}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-400">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-semibold">2nd Prize</span>
                  </div>
                  <p className="text-xs font-extrabold text-zinc-100 leading-snug">
                    {TOURNAMENT_CONFIG.secondPrize}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-2">
                  <span className="text-[11px] font-semibold text-emerald-400">
                    Entry Fee
                  </span>
                  <p className="text-sm font-extrabold font-mono-nums text-zinc-100 leading-snug">
                    {TOURNAMENT_CONFIG.entryFee}
                  </p>
                </div>
              </section>

              {/* 3-Pill Individual Awards Strip */}
              <section className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  <h3 className="text-xs font-bold text-zinc-200">
                    Individual Awards
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {TOURNAMENT_CONFIG.individualAwards.map((award) => (
                    <span
                      key={award}
                      className="px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-semibold"
                    >
                      {award}
                    </span>
                  ))}
                </div>
              </section>

              {/* Venue & Date Card */}
              <section className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-sm">
                    <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-bold font-mono-nums text-zinc-100">
                      {TOURNAMENT_CONFIG.dates}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-sm">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-zinc-300 leading-relaxed text-[13px]">
                      {TOURNAMENT_CONFIG.venueName}
                    </p>
                  </div>
                </div>

                <a
                  href={TOURNAMENT_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </section>

              {/* Tournament Rules Card */}
              <section className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3.5">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h3 className="text-sm font-bold text-zinc-100">
                    Tournament Rules
                  </h3>
                </div>
                <ul className="space-y-2.5">
                  {TOURNAMENT_CONFIG.rules.map((rule) => (
                    <li
                      key={rule}
                      className="text-[13px] text-zinc-300 leading-relaxed"
                    >
                      {rule}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {/* TAB 2: TABLE */}
          {activeTab === 'table' && (
            <section className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold text-zinc-100">Points Table</h2>
                <span className="text-xs text-zinc-400">Win = 2 Pts</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800 text-[11px] font-semibold text-zinc-400">
                      <th className="py-2.5 pr-2 w-6">#</th>
                      <th className="py-2.5 pr-2">Team</th>
                      <th className="py-2.5 px-1.5 text-center">P</th>
                      <th className="py-2.5 px-1.5 text-center">W</th>
                      <th className="py-2.5 px-1.5 text-center">L</th>
                      <th className="py-2.5 px-1.5 text-center">Pts</th>
                      <th className="py-2.5 pl-1.5 text-right">NRR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 text-xs">
                    {sortedTeams.map((team, idx) => (
                      <tr key={team.id} className="hover:bg-zinc-800/30">
                        <td className="py-3 pr-2 font-mono-nums text-zinc-400 font-semibold">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-2 font-semibold text-zinc-100 max-w-[135px] truncate">
                          {team.name}
                        </td>
                        <td className="py-3 px-1.5 text-center font-mono-nums text-zinc-300">
                          {team.played}
                        </td>
                        <td className="py-3 px-1.5 text-center font-mono-nums text-emerald-400">
                          {team.won}
                        </td>
                        <td className="py-3 px-1.5 text-center font-mono-nums text-zinc-400">
                          {team.lost}
                        </td>
                        <td className="py-3 px-1.5 text-center font-mono-nums font-bold text-zinc-100">
                          {team.points}
                        </td>
                        <td
                          className={`py-3 pl-1.5 text-right font-mono-nums font-medium ${
                            team.nrr > 0
                              ? 'text-emerald-400'
                              : team.nrr < 0
                              ? 'text-red-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          {formatNrr(team.nrr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 3: PLAYERS */}
          {activeTab === 'players' && (
            <>
              {/* Top 3 Award Leader Cards */}
              <section className="grid grid-cols-3 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-1 text-amber-500">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[10px] font-bold truncate">
                      Best Batsman
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-100 truncate">
                    {awardLeaders.bestBatsman?.name || '—'}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {awardLeaders.bestBatsman?.team || ''}
                  </p>
                  <p className="text-xs font-extrabold font-mono-nums text-emerald-400 pt-0.5">
                    {awardLeaders.bestBatsman
                      ? `${awardLeaders.bestBatsman.runs} Runs`
                      : '0 Runs'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-1 text-amber-500">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[10px] font-bold truncate">
                      Best Bowler
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-100 truncate">
                    {awardLeaders.bestBowler?.name || '—'}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {awardLeaders.bestBowler?.team || ''}
                  </p>
                  <p className="text-xs font-extrabold font-mono-nums text-emerald-400 pt-0.5">
                    {awardLeaders.bestBowler
                      ? `${awardLeaders.bestBowler.wickets} Wkts`
                      : '0 Wkts'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                  <div className="flex items-center gap-1 text-amber-500">
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[10px] font-bold truncate">
                      MVP Leader
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-100 truncate">
                    {awardLeaders.mvp?.name || '—'}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {awardLeaders.mvp?.team || ''}
                  </p>
                  <p className="text-xs font-extrabold font-mono-nums text-amber-400 pt-0.5">
                    {awardLeaders.mvp
                      ? `${calculateMvpPoints(awardLeaders.mvp)} Pts`
                      : '0 Pts'}
                  </p>
                </div>
              </section>

              {/* Filter Pills */}
              <section className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'batting', label: 'Batting' },
                    { id: 'bowling', label: 'Bowling' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlayerFilter(item.id)}
                    className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                      playerFilter === item.id
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </section>

              {/* Compact Mobile Player Stats Table */}
              <section className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold text-zinc-100">Player Stats</h2>
                  <span className="text-[11px] text-zinc-400">
                    MVP = Runs + (Wkts × 20)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 text-[11px] font-semibold text-zinc-400">
                        <th className="py-2.5 pr-2">Player (Team)</th>
                        <th className="py-2.5 px-1 text-center">M</th>
                        <th className="py-2.5 px-1 text-center">Runs</th>
                        <th className="py-2.5 px-1 text-center">SR</th>
                        <th className="py-2.5 px-1 text-center">Wkts</th>
                        <th className="py-2.5 pl-1 text-right">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80 text-xs">
                      {filteredPlayers.map((player) => (
                        <tr key={player.id} className="hover:bg-zinc-800/30">
                          <td className="py-3 pr-2 max-w-[130px]">
                            <p className="font-semibold text-zinc-100 truncate">
                              {player.name}
                            </p>
                            <p className="text-[10px] text-zinc-400 truncate">
                              {player.team}
                            </p>
                          </td>
                          <td className="py-3 px-1 text-center font-mono-nums text-zinc-300">
                            {player.matches}
                          </td>
                          <td className="py-3 px-1 text-center font-mono-nums font-bold text-zinc-100">
                            {player.runs}
                          </td>
                          <td className="py-3 px-1 text-center font-mono-nums text-zinc-300">
                            {player.sr.toFixed(1)}
                          </td>
                          <td className="py-3 px-1 text-center font-mono-nums font-bold text-emerald-400">
                            {player.wickets}
                          </td>
                          <td className="py-3 pl-1 text-right font-mono-nums text-zinc-300">
                            {player.econ.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* TAB 4: MATCHES */}
          {activeTab === 'matches' && (
            <section className="space-y-3">
              {fixtures.map((match) => (
                <article
                  key={match.id}
                  className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono-nums text-zinc-400">
                      Match #{match.matchNumber} • {match.timeSlot}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide border ${
                        match.status === 'LIVE'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : match.status === 'DONE'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                      }`}
                    >
                      {match.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold truncate ${
                        match.winner === match.teamA
                          ? 'text-emerald-400'
                          : 'text-zinc-100'
                      }`}
                    >
                      {match.teamA}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500 shrink-0 px-1">
                      vs
                    </span>
                    <span
                      className={`text-sm font-bold truncate text-right ${
                        match.winner === match.teamB
                          ? 'text-emerald-400'
                          : 'text-zinc-100'
                      }`}
                    >
                      {match.teamB}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 pt-2 border-t border-zinc-800/80 leading-relaxed">
                    {match.summary}
                  </p>
                </article>
              ))}
            </section>
          )}

          {/* TAB 5: REGISTER */}
          {activeTab === 'register' && (
            <>
              {/* Copyable UPI ID Row */}
              <section className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-zinc-400">
                    Entry Fee: <span className="text-amber-400 font-mono-nums">{TOURNAMENT_CONFIG.entryFee}</span>
                  </p>
                  <p className="text-sm font-bold font-mono-nums text-zinc-100 truncate mt-0.5">
                    {TOURNAMENT_CONFIG.upiId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="h-10 px-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-zinc-100 flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-zinc-300" />
                      <span>Copy UPI</span>
                    </>
                  )}
                </button>
              </section>

              {/* Registration Form */}
              <form
                onSubmit={handleRegisterSubmit}
                className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4"
              >
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-zinc-100">
                    Team Registration
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Register your squad for {TOURNAMENT_CONFIG.name}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-team-name"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    Team Name
                  </label>
                  <input
                    id="reg-team-name"
                    type="text"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Borivali Strikers"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-captain-name"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    Captain Name
                  </label>
                  <input
                    id="reg-captain-name"
                    type="text"
                    required
                    value={captainName}
                    onChange={(e) => setCaptainName(e.target.value)}
                    placeholder="e.g. Akash Pawar"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-whatsapp"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    WhatsApp Number
                  </label>
                  <input
                    id="reg-whatsapp"
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono-nums text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-squad-size"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    Squad Size
                  </label>
                  <input
                    id="reg-squad-size"
                    type="number"
                    min="7"
                    max="18"
                    required
                    value={squadSize}
                    onChange={(e) => setSquadSize(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-mono-nums text-zinc-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {regError && (
                  <p className="text-xs font-medium text-red-400">{regError}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingReg}
                  className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-60 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {submittingReg
                      ? 'Registering...'
                      : 'Register & Send on WhatsApp'}
                  </span>
                </button>
              </form>

              {lastWhatsappUrl && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-emerald-400">
                      Registration saved
                    </p>
                    <p className="text-[11px] text-zinc-300 mt-0.5">
                      Confirm details on WhatsApp if it did not open automatically.
                    </p>
                  </div>
                  <a
                    href={lastWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold shrink-0 whitespace-nowrap"
                  >
                    Open WhatsApp
                  </a>
                </div>
              )}
            </>
          )}
        </main>

        {/* Fixed Bottom Navigation Bar (5 Tabs) */}
        <nav
          aria-label="Primary Navigation"
          className="fixed bottom-0 left-0 right-0 z-40"
        >
          <div className="w-full max-w-md mx-auto bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 grid grid-cols-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[60px] py-2 flex flex-col items-center justify-center gap-1 transition-colors ${
                    isActive
                      ? 'text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Slide-Up Admin Modal */}
        <AdminModal
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
          teams={teams}
          fixtures={fixtures}
          players={players}
          registrations={registrations}
          onSaveMatchResult={handleSaveMatchResult}
          onSavePlayers={handleSavePlayers}
        />
      </div>
    </div>
  );
}
