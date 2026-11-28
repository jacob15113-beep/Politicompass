import { useEffect, useMemo, useState } from 'react';
import { racesForVoter, type Answers } from '../core/match';
import type { Election } from '../core/types';
import { elections } from '../data';
import { CheatSheet } from './CheatSheet';
import { Quiz } from './Quiz';
import { Results } from './Results';
import { clearProgress, loadProgress, saveProgress } from './storage';

type Screen = 'home' | 'party' | 'quiz' | 'results' | 'print';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [election, setElection] = useState<Election | null>(null);
  const [party, setParty] = useState<string | undefined>();
  const [answers, setAnswers] = useState<Answers>({});

  const races = useMemo(() => (election ? racesForVoter(election, party) : []), [election, party]);

  useEffect(() => {
    if (election) saveProgress(election.id, { party, answers });
  }, [election, party, answers]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const start = (e: Election) => {
    const saved = loadProgress(e.id);
    setElection(e);
    setParty(saved.party);
    setAnswers(saved.answers);
    setScreen(e.type === 'primary' && !saved.party ? 'party' : 'quiz');
  };

  const startOver = () => {
    if (!election) return;
    clearProgress(election.id);
    setParty(undefined);
    setAnswers({});
    setScreen(election.type === 'primary' ? 'party' : 'quiz');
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

        {screen === 'home' && <Home onPick={start} />}

        {screen === 'party' && election && (
          <PartyPick
            election={election}
            onPick={(p) => {
              setParty(p);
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
            onExit={() => setScreen(election.type === 'primary' ? 'party' : 'home')}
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
        {elections.map((e) => (
          <li key={e.id}>
            <button className="card election" onClick={() => onPick(e)}>
              <span className="election-name">
                {e.name}
                {e.status === 'sample' && <span className="badge">Sample</span>}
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
