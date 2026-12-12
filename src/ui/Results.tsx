import { useState } from 'react';
import { isRanked, matchRace, type Answers, type CandidateMatch } from '../core/match';
import { STANCE_LABELS, type Candidate, type Race } from '../core/types';

interface Props {
  races: Race[];
  answers: Answers;
  onEdit: () => void;
  onPrint: () => void;
}

export function Results({ races, answers, onEdit, onPrint }: Props) {
  return (
    <section className="results">
      <h2>Your matches</h2>
      <p className="muted">
        Scores show how closely each candidate's known positions line up with your answers. They're a starting point,
        not a recommendation. Open a candidate to see where you agree and the sources behind each position.
      </p>
      <div className="actions">
        <button onClick={onEdit}>Change answers</button>
        <button className="primary" onClick={onPrint}>Ballot cheat sheet</button>
      </div>
      {races.map((race) => (
        <RaceResultCard key={race.id} race={race} answers={answers} />
      ))}
    </section>
  );
}

function RaceResultCard({ race, answers }: { race: Race; answers: Answers }) {
  if (race.kind === 'judicial' || race.statements.length === 0) {
    return (
      <article className="card race-result">
        <h3>{race.office}</h3>
        <p className="muted small">{race.description}</p>
        <ul className="plain">
          {race.candidates.map((c) => (
            <li key={c.id} className="candidate-info">
              <CandidateName candidate={c} />
              <CandidateDetails candidate={c} />
            </li>
          ))}
        </ul>
      </article>
    );
  }

  const result = matchRace(race, answers);
  const answeredAny = result.matches.some((m) => m.answered > 0);
  // If you skipped every question, nobody is ranked; list everyone plainly.
  const ranked = answeredAny ? result.matches.filter(isRanked) : [];
  const unranked = answeredAny ? result.matches.filter((m) => !isRanked(m)) : result.matches;

  return (
    <article className="card race-result">
      <h3>{race.office}</h3>
      {race.voteFor && race.voteFor > 1 && <p className="small">Vote for up to {race.voteFor}.</p>}
      {!answeredAny && <p className="muted small">You skipped every question in this race.</p>}
      {ranked.length > 0 && (
        <ol className="plain">
          {ranked.map((m) => (
            <MatchRow key={m.candidateId} race={race} match={m} />
          ))}
        </ol>
      )}
      {unranked.length > 0 && answeredAny && (
        <>
          <h4 className="unranked-heading">Not enough information to rank</h4>
          <p className="small muted">
            We couldn't find these candidates' positions on most of the questions you answered, so they aren't ranked.
            Open a candidate to see what is known.
          </p>
        </>
      )}
      {unranked.length > 0 && (
        <ul className="plain">
          {unranked.map((m) => (
            <MatchRow key={m.candidateId} race={race} match={m} />
          ))}
        </ul>
      )}
    </article>
  );
}

/** Bio, website, background sources and deep-dive note for one candidate. */
function CandidateDetails({ candidate }: { candidate: Candidate }) {
  return (
    <>
      {candidate.bio && <p className="small">{candidate.bio}</p>}
      {candidate.sources?.length ? (
        <p className="small muted">
          Background:{' '}
          {candidate.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && ', '}
              <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
            </span>
          ))}
        </p>
      ) : null}
      {candidate.deepDive && (
        <p className="small deep-dive">
          <strong>Extra research:</strong> {candidate.deepDive.summary}{' '}
          <span className="muted">Also checked: {candidate.deepDive.checked.join(', ')}.</span>
        </p>
      )}
      {candidate.website && (
        <p className="small">
          <a href={candidate.website} target="_blank" rel="noreferrer">Campaign website</a>
        </p>
      )}
    </>
  );
}

function CandidateName({ candidate }: { candidate: Candidate }) {
  return (
    <span className="candidate-name">
      {candidate.name}
      {candidate.party && <span className="muted"> · {candidate.party}</span>}
      {candidate.incumbent && <span className="badge">Incumbent</span>}
    </span>
  );
}

function MatchRow({ race, match }: { race: Race; match: CandidateMatch }) {
  const [open, setOpen] = useState(false);
  const candidate = race.candidates.find((c) => c.id === match.candidateId)!;
  const ranked = isRanked(match);

  return (
    <li className="match">
      <button className="match-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="match-top">
          <CandidateName candidate={candidate} />
          {ranked && <span className="score">{match.score}%</span>}
        </span>
        {ranked && (
          <span className="bar" aria-hidden>
            <span className="bar-fill" style={{ width: `${match.score}%` }} />
          </span>
        )}
        {match.answered > 0 && (
          <span className={`small ${ranked ? 'muted' : 'warn'}`}>
            {match.compared === 0
              ? 'No known positions on the questions you answered.'
              : ranked
                ? `Based on ${match.compared} of ${match.answered} questions you answered.`
                : `Positions known on only ${match.compared} of ${match.answered} questions you answered.`}
          </span>
        )}
      </button>

      {open && (
        <div className="breakdown">
          <CandidateDetails candidate={candidate} />
          {match.comparisons.map((c) => {
            const statement = race.statements.find((s) => s.id === c.statementId)!;
            const position = statement.positions[candidate.id];
            return (
              <div key={c.statementId} className="comparison">
                <p className="small statement-ref">{statement.text}</p>
                <p className="small">
                  You: <strong>{STANCE_LABELS[c.voter]}</strong> · {candidate.name}:{' '}
                  <strong>{c.candidate === null ? 'Unknown' : STANCE_LABELS[c.candidate]}</strong>
                </p>
                {position && <p className="small muted">{position.summary}</p>}
                {position?.sources.length ? (
                  <ul className="sources">
                    {position.sources.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </li>
  );
}
