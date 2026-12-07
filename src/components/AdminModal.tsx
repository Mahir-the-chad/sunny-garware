import React, { useEffect, useState } from 'react';
import { Check, Lock, ShieldCheck, Trophy, UserPlus, Users, X } from 'lucide-react';
import { Fixture, Player, Registration, Team } from '../types/tournament';
import {
  addCricketOvers,
  calculateEconomy,
  calculateStrikeRate,
  recomputeStandings,
} from '../data/defaults';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  fixtures: Fixture[];
  players: Player[];
  registrations: Registration[];
  onSaveMatchResult: (updatedFixtures: Fixture[], updatedTeams: Team[]) => Promise<void>;
  onSavePlayers: (updatedPlayers: Player[]) => Promise<void>;
}

type AdminSection = 'match' | 'player' | 'registrations';

const ADMIN_PASSCODE = '1234';

export default function AdminModal({
  isOpen,
  onClose,
  teams,
  fixtures,
  players,
  registrations,
  onSaveMatchResult,
  onSavePlayers,
}: AdminModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeSection, setActiveSection] = useState<AdminSection>('match');

  // Match result form state
  const [selectedMatchId, setSelectedMatchId] = useState<string>('');
  const [runsA, setRunsA] = useState<string>('');
  const [oversA, setOversA] = useState<string>('');
  const [runsB, setRunsB] = useState<string>('');
  const [oversB, setOversB] = useState<string>('');
  const [winner, setWinner] = useState<string>('');
  const [matchSaving, setMatchSaving] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState('');

  // Player stats form state
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('new');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerTeam, setNewPlayerTeam] = useState(teams[0]?.name || 'Sunny XI');
  const [addMatches, setAddMatches] = useState('1');
  const [addRuns, setAddRuns] = useState('0');
  const [addBalls, setAddBalls] = useState('0');
  const [addWickets, setAddWickets] = useState('0');
  const [addRunsConceded, setAddRunsConceded] = useState('0');
  const [addOversBowled, setAddOversBowled] = useState('0');
  const [playerSaving, setPlayerSaving] = useState(false);
  const [playerFeedback, setPlayerFeedback] = useState('');

  // Reset transient feedback when opening/closing
  useEffect(() => {
    if (!isOpen) {
      setPinInput('');
      setPinError('');
      setMatchFeedback('');
      setPlayerFeedback('');
    }
  }, [isOpen]);

  // Initialize selected match when fixtures load or modal opens
  useEffect(() => {
    if (isOpen && fixtures.length > 0 && !selectedMatchId) {
      const firstEditable =
        fixtures.find((f) => f.status !== 'DONE') || fixtures[0];
      if (firstEditable) {
        setSelectedMatchId(firstEditable.id);
        setRunsA(firstEditable.runsA ? String(firstEditable.runsA) : '');
        setOversA(firstEditable.oversA ? String(firstEditable.oversA) : '5.0');
        setRunsB(firstEditable.runsB ? String(firstEditable.runsB) : '');
        setOversB(firstEditable.oversB ? String(firstEditable.oversB) : '5.0');
        setWinner(firstEditable.winner || firstEditable.teamA);
      }
    }
  }, [isOpen, fixtures, selectedMatchId]);

  // Sync match inputs when selecting another match
  const handleSelectMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
    setMatchFeedback('');
    const found = fixtures.find((f) => f.id === matchId);
    if (found) {
      setRunsA(found.runsA ? String(found.runsA) : '');
      setOversA(found.oversA ? String(found.oversA) : '5.0');
      setRunsB(found.runsB ? String(found.runsB) : '');
      setOversB(found.oversB ? String(found.oversB) : '5.0');
      setWinner(found.winner || found.teamA);
    }
  };

  // Initialize player selector
  useEffect(() => {
    if (isOpen && players.length > 0 && selectedPlayerId === 'new' && !newPlayerName) {
      setSelectedPlayerId(players[0].id);
    }
  }, [isOpen, players, selectedPlayerId, newPlayerName]);

  if (!isOpen) return null;

  const selectedMatch = fixtures.find((f) => f.id === selectedMatchId) || fixtures[0];

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PASSCODE) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Incorrect PIN');
      setPinInput('');
    }
  };

  const handleMatchSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch) return;

    const parsedRunsA = Math.max(0, Number(runsA) || 0);
    const parsedOversA = Math.max(0.1, Math.min(5, Number(oversA) || 5.0));
    const parsedRunsB = Math.max(0, Number(runsB) || 0);
    const parsedOversB = Math.max(0.1, Math.min(5, Number(oversB) || 5.0));
    const chosenWinner = winner || selectedMatch.teamA;

    const summary = `${chosenWinner} won • ${parsedRunsA} (${parsedOversA.toFixed(1)}) vs ${parsedRunsB} (${parsedOversB.toFixed(1)})`;

    const updatedFixtures: Fixture[] = fixtures.map((f) =>
      f.id === selectedMatch.id
        ? {
            ...f,
            status: 'DONE',
            runsA: parsedRunsA,
            oversA: parsedOversA,
            runsB: parsedRunsB,
            oversB: parsedOversB,
            winner: chosenWinner,
            summary,
          }
        : f
    );

    const updatedTeams = recomputeStandings(teams, updatedFixtures);

    setMatchSaving(true);
    setMatchFeedback('');
    try {
      await onSaveMatchResult(updatedFixtures, updatedTeams);
      setMatchFeedback('Match result & points table updated.');
    } catch {
      setMatchFeedback('Saved locally; sync retry pending.');
    } finally {
      setMatchSaving(false);
    }
  };

  const handlePlayerSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const deltaMatches = Math.max(0, parseInt(addMatches, 10) || 0);
    const deltaRuns = Math.max(0, parseInt(addRuns, 10) || 0);
    const deltaBalls = Math.max(0, parseInt(addBalls, 10) || 0);
    const deltaWickets = Math.max(0, parseInt(addWickets, 10) || 0);
    const deltaRunsConceded = Math.max(0, parseInt(addRunsConceded, 10) || 0);
    const deltaOvers = Math.max(0, parseFloat(addOversBowled) || 0);

    let updatedPlayers: Player[];

    if (selectedPlayerId === 'new') {
      const cleanName = newPlayerName.trim();
      if (!cleanName) {
        setPlayerFeedback('Please enter a player name.');
        return;
      }

      const newEntry: Player = {
        id: `p-${Date.now()}`,
        name: cleanName,
        team: newPlayerTeam || teams[0]?.name || 'Sunny XI',
        matches: deltaMatches,
        runs: deltaRuns,
        ballsFaced: deltaBalls,
        wickets: deltaWickets,
        runsConceded: deltaRunsConceded,
        oversBowled: deltaOvers,
        sr: calculateStrikeRate(deltaRuns, deltaBalls),
        econ: calculateEconomy(deltaRunsConceded, deltaOvers),
      };

      updatedPlayers = [...players, newEntry];
    } else {
      updatedPlayers = players.map((p) => {
        if (p.id !== selectedPlayerId) return p;
        const totalMatches = p.matches + deltaMatches;
        const totalRuns = p.runs + deltaRuns;
        const totalBalls = p.ballsFaced + deltaBalls;
        const totalWickets = p.wickets + deltaWickets;
        const totalRunsConceded = p.runsConceded + deltaRunsConceded;
        const totalOvers = addCricketOvers(p.oversBowled, deltaOvers);

        return {
          ...p,
          matches: totalMatches,
          runs: totalRuns,
          ballsFaced: totalBalls,
          wickets: totalWickets,
          runsConceded: totalRunsConceded,
          oversBowled: totalOvers,
          sr: calculateStrikeRate(totalRuns, totalBalls),
          econ: calculateEconomy(totalRunsConceded, totalOvers),
        };
      });
    }

    setPlayerSaving(true);
    setPlayerFeedback('');
    try {
      await onSavePlayers(updatedPlayers);
      setPlayerFeedback('Player stats updated.');
      setNewPlayerName('');
      setAddMatches('1');
      setAddRuns('0');
      setAddBalls('0');
      setAddWickets('0');
      setAddRunsConceded('0');
      setAddOversBowled('0');
    } catch {
      setPlayerFeedback('Saved locally; sync retry pending.');
    } finally {
      setPlayerSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Controls"
    >
      <div className="w-full max-w-md mx-auto bg-zinc-900 border-t border-x border-zinc-800 rounded-t-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Drag handle & Header */}
        <div className="pt-3 px-5 pb-4 border-b border-zinc-800 shrink-0">
          <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-emerald-400">
                {unlocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <h2 className="text-base font-bold text-zinc-100">
                {unlocked ? 'Tournament Admin' : 'Admin Access'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Modal"
              className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 space-y-5">
          {!unlocked ? (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="admin-pin-input"
                  className="block text-xs font-semibold text-zinc-400"
                >
                  Admin PIN
                </label>
                <input
                  id="admin-pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter PIN"
                  className="w-full h-12 px-4 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 text-base tracking-widest"
                />
                {pinError && (
                  <p className="text-xs font-medium text-red-400">{pinError}</p>
                )}
              </div>
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-zinc-950 font-bold text-sm transition-all"
              >
                Unlock
              </button>
            </form>
          ) : (
            <>
              {/* Section Switcher */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveSection('match')}
                  className={`py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeSection === 'match'
                      ? 'bg-zinc-800 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>Matches</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('player')}
                  className={`py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeSection === 'player'
                      ? 'bg-zinc-800 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Players</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('registrations')}
                  className={`py-2.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeSection === 'registrations'
                      ? 'bg-zinc-800 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Teams ({registrations.length})</span>
                </button>
              </div>

              {/* Section 1: Update Match Result */}
              {activeSection === 'match' && selectedMatch && (
                <form onSubmit={handleMatchSave} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">
                      Select Match
                    </label>
                    <select
                      value={selectedMatch.id}
                      onChange={(e) => handleSelectMatch(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-emerald-500"
                    >
                      {fixtures.map((f) => (
                        <option key={f.id} value={f.id}>
                          Match #{f.matchNumber}: {f.teamA} vs {f.teamB} ({f.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Team A Score */}
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                    <p className="text-xs font-semibold text-zinc-300">
                      {selectedMatch.teamA}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">Runs</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={runsA}
                          onChange={(e) => setRunsA(e.target.value)}
                          placeholder="0"
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">Overs</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="5.0"
                          required
                          value={oversA}
                          onChange={(e) => setOversA(e.target.value)}
                          placeholder="5.0"
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Team B Score */}
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                    <p className="text-xs font-semibold text-zinc-300">
                      {selectedMatch.teamB}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">Runs</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={runsB}
                          onChange={(e) => setRunsB(e.target.value)}
                          placeholder="0"
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">Overs</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="5.0"
                          required
                          value={oversB}
                          onChange={(e) => setOversB(e.target.value)}
                          placeholder="5.0"
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Winner Selector */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">
                      Select Winner
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[selectedMatch.teamA, selectedMatch.teamB].map((teamName) => (
                        <button
                          key={teamName}
                          type="button"
                          onClick={() => setWinner(teamName)}
                          className={`h-11 px-3 rounded-xl text-xs font-semibold border transition-colors truncate ${
                            winner === teamName
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          {teamName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {matchFeedback && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{matchFeedback}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={matchSaving}
                    className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold text-sm transition-colors"
                  >
                    {matchSaving ? 'Saving...' : 'Save Result'}
                  </button>
                </form>
              )}

              {/* Section 2: Add / Update Player Stats */}
              {activeSection === 'player' && (
                <form onSubmit={handlePlayerSave} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">
                      Player
                    </label>
                    <select
                      value={selectedPlayerId}
                      onChange={(e) => {
                        setSelectedPlayerId(e.target.value);
                        setPlayerFeedback('');
                      }}
                      className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-emerald-500"
                    >
                      <option value="new">+ Add New Player</option>
                      {players.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.team})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedPlayerId === 'new' && (
                    <div className="grid grid-cols-1 gap-3 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">
                          Player Name
                        </label>
                        <input
                          type="text"
                          required
                          value={newPlayerName}
                          onChange={(e) => setNewPlayerName(e.target.value)}
                          placeholder="e.g. Swapnil Desai"
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] text-zinc-400">Team</label>
                        <select
                          value={newPlayerTeam}
                          onChange={(e) => setNewPlayerTeam(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm focus:outline-none focus:border-emerald-500"
                        >
                          {teams.map((t) => (
                            <option key={t.id} value={t.name}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Matches</label>
                      <input
                        type="number"
                        min="0"
                        value={addMatches}
                        onChange={(e) => setAddMatches(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Runs</label>
                      <input
                        type="number"
                        min="0"
                        value={addRuns}
                        onChange={(e) => setAddRuns(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Balls Faced</label>
                      <input
                        type="number"
                        min="0"
                        value={addBalls}
                        onChange={(e) => setAddBalls(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Wickets</label>
                      <input
                        type="number"
                        min="0"
                        value={addWickets}
                        onChange={(e) => setAddWickets(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Runs Conceded</label>
                      <input
                        type="number"
                        min="0"
                        value={addRunsConceded}
                        onChange={(e) => setAddRunsConceded(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-zinc-400">+Overs Bowled</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={addOversBowled}
                        onChange={(e) => setAddOversBowled(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm font-mono-nums focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {playerFeedback && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{playerFeedback}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={playerSaving}
                    className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 font-bold text-sm transition-colors"
                  >
                    {playerSaving ? 'Saving...' : 'Save Player Stats'}
                  </button>
                </form>
              )}

              {/* Section 3: Registered Teams List */}
              {activeSection === 'registrations' && (
                <div className="space-y-3">
                  {registrations.length === 0 ? (
                    <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 text-center space-y-1">
                      <p className="text-sm font-semibold text-zinc-200">
                        No teams registered yet
                      </p>
                      <p className="text-xs text-zinc-400">
                        Submissions from the Register tab appear here automatically.
                      </p>
                    </div>
                  ) : (
                    registrations.map((reg, idx) => (
                      <div
                        key={reg.id}
                        className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-zinc-100 truncate">
                            {idx + 1}. {reg.teamName}
                          </h3>
                          <span className="text-xs font-mono-nums text-emerald-400 shrink-0">
                            {reg.squadSize} Players
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          Captain: <span className="text-zinc-200">{reg.captainName}</span>
                        </p>
                        <p className="text-xs text-zinc-400 font-mono-nums">
                          WhatsApp: <span className="text-zinc-200">{reg.whatsapp}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
