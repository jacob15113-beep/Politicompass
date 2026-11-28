import { useState } from 'react';
import { IMPORTANCE_LABELS, type Answers, type Importance } from '../core/match';
import { STANCE_LABELS, STANCES, type Race, type Stance, type Statement } from '../core/types';

interface Step {
  race: Race;
  statement: Statement;
}

interface Props {
  races: Race[];
  answers: Answers;
  onChange: (answers: Answers) => void;
  onDone: () => void;
  onExit: () => void;
}

const IMPORTANCES: Importance[] = [1, 2, 3];

export function Quiz({ races, answers, onChange, onDone, onExit }: Props) {
  // Judicial races have no statements, so they're skipped here and shown in results.
  const steps: Step[] = races.flatMap((race) => race.statements.map((statement) => ({ race, statement })));
  const firstUnanswered = steps.findIndex((s) => !answers[s.statement.id]);
  const [index, setIndex] = useState(firstUnanswered === -1 ? 0 : firstUnanswered);

  if (steps.length === 0) {
    return (
      <section className="card">
        <p>This ballot has no questions yet. See the results page for candidate information.</p>
        <button className="primary" onClick={onDone}>See results</button>
      </section>
    );
  }

  const { race, statement } = steps[index];
  const answer = answers[statement.id];
  const raceStepIndex = steps.filter((s, i) => i < index && s.race.id === race.id).length;
  const raceStepCount = steps.filter((s) => s.race.id === race.id).length;
  const isFirstOfRace = raceStepIndex === 0;

  const next = () => (index + 1 < steps.length ? setIndex(index + 1) : onDone());
  const back = () => (index > 0 ? setIndex(index - 1) : onExit());

  const setStance = (stance: Stance) => {
    onChange({ ...answers, [statement.id]: { stance, importance: answer?.importance ?? 2 } });
  };
  const setImportance = (importance: Importance) => {
    if (answer) onChange({ ...answers, [statement.id]: { ...answer, importance } });
  };
  const skip = () => {
    const rest = { ...answers };
    delete rest[statement.id];
    onChange(rest);
    next();
  };

  return (
    <section className="quiz">
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index + 1}>
        <div className="progress-fill" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="muted small">Question {index + 1} of {steps.length}</p>

      <div className="race-header">
        <h2>{race.office}</h2>
        {isFirstOfRace && <p className="muted">{race.description}</p>}
        <p className="muted small">Question {raceStepIndex + 1} of {raceStepCount} for this race</p>
      </div>

      <div className="card statement-card">
        <span className="topic">{statement.topic}</span>
        <p className="statement">{statement.text}</p>
        {statement.context && <p className="muted small">{statement.context}</p>}

        <div className="stances" role="radiogroup" aria-label="How much do you agree?">
          {STANCES.map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={answer?.stance === s}
              className={`stance stance-${s} ${answer?.stance === s ? 'selected' : ''}`}
              onClick={() => setStance(s)}
            >
              {STANCE_LABELS[s]}
            </button>
          ))}
        </div>

        {answer && (
          <div className="importance">
            <span className="small">How much does this matter to you?</span>
            <div className="chips" role="radiogroup" aria-label="Importance">
              {IMPORTANCES.map((i) => (
                <button
                  key={i}
                  role="radio"
                  aria-checked={answer.importance === i}
                  className={`chip ${answer.importance === i ? 'selected' : ''}`}
                  onClick={() => setImportance(i)}
                >
                  {IMPORTANCE_LABELS[i]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="nav">
        <button onClick={back}>Back</button>
        <button className="link" onClick={skip}>Skip</button>
        <button className="primary" onClick={next} disabled={!answer}>
          {index + 1 < steps.length ? 'Next' : 'See results'}
        </button>
      </div>
    </section>
  );
}
