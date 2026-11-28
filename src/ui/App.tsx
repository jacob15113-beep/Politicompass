import { useEffect, useMemo, useState } from 'react';
import { areaOptions, racesForVoter, type AreaPicks, type Answers } from '../core/match';
import type { Election } from '../core/types';
import { allElections, elections } from '../data';
import { CheatSheet } from './CheatSheet';
import { Quiz } from './Quiz';
import { Results } from './Results';
import { clearProgress, loadProgress, saveProgress } from './storage';

type Screen = 'home' | 'party' | 'areas' | 'quiz' | 'results' | 'print';

// Add ?drafts to the URL to preview elections whose research isn't reviewed yet.
const showDrafts = typeof location !== 'undefined' && new URLSearchParams(location.search).has('drafts');
const today = new Date().toISOString().slice(0, 10);

/** The next setup screen a voter still needs before the quiz. */
function nextScreen(e: Election, party: string | undefined, areas: AreaPicks | undefined): Screen {
  if (e.type === 'primary' && party === undefined) return 'party';
  if (areas === undefined && areaOptions(e).length > 0) return 'areas';
  return 'quiz';
}

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [election, setElection] = useState<Election | null>(null);
  const [party, setParty] = useState<string | undefined>();
  const [areas, setAreas] = useState<AreaPicks | undefined>();
  const [answers, setAnswers] = useState<Answers>({});

  const races = useMemo(() => (election ? racesForVoter(election, party, areas) : []), [election, party, areas]);

  useEffect(() => {
    if (election) saveProgress(election.id, { party, areas, answers });
  }, [election, party, areas, answers]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const start = (e: Election) => {
    const saved = loadProgress(e.id);
    setElection(e);
    setParty(saved.party);
    setAreas(saved.areas);
    setAnswers(saved.answers);
    setScreen(nextScreen(e, saved.party, saved.areas));
  };

  const startOver = () => {
    if (!election) return;
    clearProgress(election.id);
    setParty(undefined);
    setAreas(undefined);
    setAnswers({});
    setScreen(nextScreen(election, undefined, undefined));
  };

  return (
    <div className="app">
      <header className="no-print">
        <button className="brand" onClick={() => setScreen('home')}>
          <span aria-hidden>🧭</span> Politicompass
        </button>
        {election && screen !== 'home' && (
          <button className="link small" onClick={startOver}>Start over</button>
        )}
      </header>

      <main>
        {election?.status === 'sample' && screen !== 'home' && (
          <p className="notice no-print">Sample data: these candidates and positions are fictional.</p>
        )}
        {election?.status === 'draft' && screen !== 'home' && (
          <p className="notice no-print">Draft research: not yet reviewed. Check the sources before relying on it.</p>
        )}
        {election && election.date < today && screen !== 'home' && (
          <p className="notice no-print">This election is over. It's kept here for testing and to show how the app works.</p>
        )}

        {screen === 'home' && <Home onPick={start} />}

        {screen === 'party' && election && (
          <PartyPick
            election={election}
            onPick={(p) => {
              // '' records "unaffiliated" so the party screen isn't shown again.
              const picked = p ?? '';
              setParty(picked);
              setScreen(nextScreen(election, picked, areas));
            }}
          />
        )}

        {screen === 'areas' && election && (
          <AreaPick
            election={election}
            initial={areas ?? {}}
            onDone={(picks) => {
              setAreas(picks);
              setScreen('quiz');
            }}
          />
        )}

        {screen === 'quiz' && election && (
          <Quiz
            races={races}
            answers={answers}
            onChange={setAnswers}
            onDone={() => setScreen('results')}
            onExit={() => setScreen(areaOptions(election).length ? 'areas' : election.type === 'primary' ? 'party' : 'home')}
          />
        )}

        {screen === 'results' && election && (
          <Results races={races} answers={answers} onEdit={() => setScreen('quiz')} onPrint={() => setScreen('print')} />
        )}

        {screen === 'print' && election && (
          <CheatSheet election={election} races={races} answers={answers} onBack={() => setScreen('results')} />
        )}
      </main>

      <footer className="no-print small muted">
        Nonpartisan. Your answers stay on this device and are never sent anywhere.
      </footer>
    </div>
  );
}

function Home({ onPick }: { onPick: (e: Election) => void }) {
  return (
    <section>
      <h1>Know your whole ballot</h1>
      <p className="lead">
        Answer a few agree-or-disagree questions and see which candidates on your ballot share your views, including
        the down-ballot races most people guess on.
      </p>
      <h2>Pick an election</h2>
      <ul className="plain election-list">
        {(showDrafts ? [...allElections].sort((a, b) => a.date.localeCompare(b.date)) : elections).map((e) => (
          <li key={e.id}>
            <button className="card election" onClick={() => onPick(e)}>
              <span className="election-name">
                {e.name}
                {e.status === 'sample' && <span className="badge">Sample</span>}
                {e.status === 'draft' && <span className="badge">Draft</span>}
                {e.date < today && <span className="badge">Past</span>}
              </span>
              <span className="muted small">
                {e.state} ·{' '}
                {new Date(`${e.date}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                {' · '}
                {e.races.length} races
              </span>
              {e.notes && <span className="small">{e.notes}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PartyPick({ election, onPick }: { election: Election; onPick: (party: string | undefined) => void }) {
  return (
    <section>
      <h2>Which party are you registered with?</h2>
      <p className="muted">
        Kentucky has closed primaries: you can only vote in the primary for the party you're registered with. Not sure?
        Check your registration at <a href="https://govoteky.com/" target="_blank" rel="noreferrer">GoVoteKY.com</a>.
      </p>
      <div className="stack">
        {election.parties?.map((p) => (
          <button key={p} className="card choice" onClick={() => onPick(p)}>{p}</button>
        ))}
        <button className="card choice" onClick={() => onPick(undefined)}>
          Other / unaffiliated
          <span className="muted small"> (nonpartisan races only)</span>
        </button>
      </div>
    </section>
  );
}

/** District value that matches no race, e.g. for voters who live outside every city. */
const NONE = 'none';

function AreaPick({ election, initial, onDone }: { election: Election; initial: AreaPicks; onDone: (picks: AreaPicks) => void }) {
  const options = areaOptions(election);
  const [picks, setPicks] = useState<AreaPicks>(initial);

  return (
    <section>
      <h2>Which districts are you in?</h2>
      <p className="muted">
        Some races only appear on part of the ballot. {election.areaHelp ?? 'Your sample ballot or voter registration lists your districts.'}{' '}
        If you're not sure, leave it on "Not sure" and you'll see every option.
      </p>
      <div className="card">
        {options.map(({ type, names }) => (
          <label key={type} className="area-field">
            <span className="small">{type}</span>
            <select
              value={picks[type] ?? ''}
              onChange={(ev) => {
                const next = { ...picks };
                if (ev.target.value) next[type] = ev.target.value;
                else delete next[type];
                setPicks(next);
              }}
            >
              <option value="">Not sure (show all)</option>
              {names.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
              <option value={NONE}>None of these</option>
            </select>
          </label>
        ))}
      </div>
      <button className="primary" onClick={() => onDone(picks)}>Continue</button>
    </section>
  );
}
