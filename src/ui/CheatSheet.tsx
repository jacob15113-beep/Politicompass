import { isRanked, matchRace, type Answers } from '../core/match';
import type { Election, Race } from '../core/types';

interface Props {
  election: Election;
  races: Race[];
  answers: Answers;
  onBack: () => void;
}

/** Printable one-page summary to bring into the voting booth. */
export function CheatSheet({ election, races, answers, onBack }: Props) {
  const date = new Date(`${election.date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <section className="cheatsheet">
      <div className="actions no-print">
        <button onClick={onBack}>Back to results</button>
        <button className="primary" onClick={() => window.print()}>Print</button>
      </div>
      <h2>{election.name}</h2>
      <p className="muted">{date}</p>
      <table>
        <thead>
          <tr>
            <th>Race</th>
            <th>Your closest match</th>
            <th>My choice</th>
          </tr>
        </thead>
        <tbody>
          {races.map((race) => {
            let best = '—';
            if (race.candidates.length === 1) {
              best = `Unopposed: ${race.candidates[0].name}`;
            } else if (race.statements.length > 0) {
              const matches = matchRace(race, answers).matches;
              const top = matches.find(isRanked);
              if (top) {
                const c = race.candidates.find((x) => x.id === top.candidateId)!;
                best = `${c.name} (${top.score}%)`;
                if (matches.some((m) => m.answered > 0 && !isRanked(m))) best += ' *';
              } else if (matches.some((m) => m.answered > 0)) {
                best = 'Not enough information';
              }
            }
            return (
              <tr key={race.id}>
                <td>{race.office}</td>
                <td>{best}</td>
                <td className="write-in" />
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="small muted">
        * At least one other candidate in this race has too little public information to rank. Matches are based on
        your answers and published positions; the final choice is yours.
      </p>
    </section>
  );
}
