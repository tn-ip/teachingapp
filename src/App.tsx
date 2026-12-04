import { useEffect, useMemo, useState } from "react";
import {
  CHOICES,
  difficultyLabel,
  isStudentStage,
  mapStages,
  questionsFor,
  solutionAttribution,
  solutionFor,
  stageById,
  type Choice,
  type Difficulty,
  type Question,
} from "./bank";
import { HoneycombMap } from "./HoneycombMap";
import { canEnterStage } from "./bandUnlock";
import { BAND_UNLOCK_ENABLED, isPracticeDrillRun, practiceDrillEnabled } from "./features";
import { AccountBar } from "./AccountBar";
import { J18Figure } from "./J18Figure";
import { MathView } from "./MathView";
import { questionById } from "./questions";
import {
  advanceMapPractice,
  choiceOrder,
  grantPerfectRun,
  isMapPracticeRun,
  loadProgress,
  paperAnswer,
  perfectCount,
  pickIsCorrect,
  saveProgress,
  scoreRun,
  remedialOffer,
  stageClearedBy,
  startLogbookRetry,
  startMapPractice,
  startRun,
  type Progress,
  type Run,
} from "./progress";
import { SchoolProgress } from "./SchoolProgress";
import { ErrorLogbook } from "./ErrorLogbook";
import { queueErrorLogEvent } from "./accountSync";
import { eventForQuestion, eventsForRun, type ErrorLogRow } from "./errorLog";
import { useAccountSync } from "./useAccountSync";

type Screen = "map" | "quiz" | "result" | "school" | "logbook";

/**
 * Quiz or result for an open run, once the student has left the map.
 * A hidden practice drill is not a screen. Cold open does not call this.
 */
function screenForProgress(saved: Progress): Screen {
  if (!saved.run) return "map";
  if (!isStudentStage(saved.run.stage)) return "map";
  if (isPracticeDrillRun(saved.run) && !practiceDrillEnabled(saved.run.stage)) return "map";
  // A legacy 3-item map Practice session was marked at its end; do not revive
  // its end-of-run Result on a cold open.
  if (isMapPracticeRun(saved.run) && saved.run.marked) return "map";
  return saved.run.marked ? "result" : "quiz";
}

function enabledPracticeNote(): string {
  const enabled = mapStages.some((stage) => practiceDrillEnabled(stage.id));
  if (!enabled) return "";
  return "✏️ Two practice questions for each wrong one (keep updating). Practice does not star the stage.";
}

function practiceHint(run: Run, questionId: string): string {
  for (const repair of run.repairs ?? []) {
    const slot = repair.ids.indexOf(questionId);
    if (slot < 0) continue;
    return `Practice for paper question ${repair.paperNumber} · ${slot + 1} of 2`;
  }
  return "Practice";
}

function DifficultyChip({ difficulty }: { difficulty: Difficulty }) {
  const label = difficultyLabel(difficulty);
  const name = difficulty === "unknown" ? "Not tagged yet" : label;
  return (
    <span
      className={`diff diff-${difficulty}`}
      title={`Difficulty: ${name}`}
      aria-label={`Difficulty: ${name}`}
    >
      {label}
    </span>
  );
}

function WorkedSolutionView({
  question,
  paperKey,
  shuffled,
}: {
  question: Question;
  paperKey: Choice;
  shuffled: boolean;
}) {
  const solution = solutionFor(question.id);
  const steps = solution?.solutionSteps.trim() ?? "";
  const url = solution?.solutionSourceUrl ?? null;
  const videoUrl = solution?.videoUrl ?? null;
  let fallback = "No written solution is stored for this question yet.";
  if (solution?.hasDiagram && !steps) {
    fallback = "mathseasy’s write-up for this question is a diagram, so it is not embedded here.";
  } else if (!url) {
    fallback = "Sample Paper has no mathseasy 題解 page. The key is above.";
  }

  return (
    <section className="solution" aria-label="Worked solution">
      <p className="solution-label">題解 · Worked solution</p>
      {shuffled ? (
        <p className="shuffle-note">
          Options were shuffled for this run, so a letter in this scheme may not match the letter you tapped.
        </p>
      ) : null}
      {steps ? <MathView text={steps} /> : <p className="solution-missing">{fallback}</p>}
      {solution?.hasDiagram && url ? (
        <p className="solution-note">
          原頁有圖，不在這裡顯示。{" "}
          <a href={url} target="_blank" rel="noopener noreferrer">
            圖見原頁
          </a>
        </p>
      ) : null}
      {solution?.sourceAnswer && !solution.answerMatches ? (
        <p className="solution-note">
          mathseasy marks {solution.sourceAnswer}. This bank’s key is {question.answer}. On this paper that choice is {paperKey}.
        </p>
      ) : null}
      {videoUrl ? (
        <a className="solution-source video" href={videoUrl} target="_blank" rel="noopener noreferrer">
          Video by Thomas Fok
        </a>
      ) : null}
    </section>
  );
}

function PracticeWorking({ question }: { question: Question }) {
  const steps = question.steps ?? [];
  if (steps.length === 0) return null;
  return (
    <section className="solution" aria-label="Practice working">
      <p className="solution-label">Working</p>
      <ol className="steps">
        {steps.map((step, index) => (
          <li key={index}>
            <span className="step-mark">{step.mark}</span>
            <div>
              <MathView text={step.text} />
              {step.note ? <span className="step-note">{step.note}</span> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Under a minute: `0s`, `12s`. From 60s: `1:00`, `1:05`. */
export function formatElapsed(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function QuestionTimer({ resetKey }: { resetKey: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    setElapsed(0);
    let timeoutId = 0;

    const tick = () => {
      const elapsedMs = Date.now() - startedAt;
      setElapsed(Math.floor(elapsedMs / 1000));
      timeoutId = window.setTimeout(tick, 1000 - (elapsedMs % 1000));
    };
    timeoutId = window.setTimeout(tick, 1000);

    const onWake = () => {
      if (document.visibilityState === "hidden") return;
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    };
    document.addEventListener("visibilitychange", onWake);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [resetKey]);

  const label = formatElapsed(elapsed);
  return (
    <div
      className="question-timer"
      role="timer"
      title="Time on this question"
      aria-label={`Time on this question: ${label}`}
    >
      <span className="question-timer-label">Time</span>
      <span className="question-timer-value">{label}</span>
    </div>
  );
}

export function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  // Cold open is always the map. The open run stays saved for Continue / Review.
  const [screen, setScreen] = useState<Screen>("map");
  const [confirmReset, setConfirmReset] = useState(false);
  const [logbookStudent, setLogbookStudent] = useState<{ id: string; name: string } | null>(null);
  const account = useAccountSync(progress, setProgress, (next) => {
    setProgress(next);
    // Hydrate progress only. Do not pull a cold open off the map into the open run.
    setScreen((current) =>
      current === "map" || current === "school" || current === "logbook"
        ? current
        : screenForProgress(next),
    );
  });
  const signedIn = Boolean(account.label);
  const teacher = account.role === "teacher";

  useEffect(() => {
    if (!teacher && screen === "school") setScreen("map");
  }, [teacher, screen]);

  useEffect(() => {
    if (screen === "logbook" && !teacher && !signedIn) setScreen("map");
  }, [teacher, signedIn, screen]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const stageIds = mapStages.map((stage) => stage.id);
  const clearedCount = stageIds.filter((id) => progress.cleared.includes(id)).length;
  const run = progress.run;
  const drillBlocked = Boolean(run && isPracticeDrillRun(run) && !practiceDrillEnabled(run.stage));
  const stageBlocked = Boolean(run && !isStudentStage(run.stage));
  const studentScreen: Screen =
    (drillBlocked || stageBlocked) && screen !== "school" && screen !== "logbook" ? "map" : screen;

  useEffect(() => {
    if ((!drillBlocked && !stageBlocked) || screen === "school" || screen === "map" || screen === "logbook") {
      return;
    }
    setScreen("map");
  }, [drillBlocked, stageBlocked, screen]);

  function update(next: Progress, nextScreen?: Screen) {
    setProgress(next);
    if (nextScreen) setScreen(nextScreen);
  }

  function openStage(stageId: string) {
    if (!isStudentStage(stageId)) return;
    const resumeOpenPaper =
      run &&
      run.stage === stageId &&
      !run.marked &&
      !isMapPracticeRun(run) &&
      run.entry !== "logbook" &&
      (practiceDrillEnabled(run.stage) || !isPracticeDrillRun(run));
    if (resumeOpenPaper) {
      setScreen("quiz");
      return;
    }
    if (!canEnterStage(mapStages, progress.perfectRuns, teacher, stageId)) return;
    const next = startRun(progress, stageId, "stage");
    if (next) update(next, "quiz");
  }

  function beginDrill() {
    if (!run || !practiceDrillEnabled(run.stage)) return;
    const next = startRun(progress, run.stage, "drill");
    if (next) update(next, "quiz");
  }

  function beginMapPractice(stageId: string) {
    if (!isStudentStage(stageId) || !practiceDrillEnabled(stageId)) return;
    if (run && run.stage === stageId && !run.marked && isMapPracticeRun(run)) {
      setScreen("quiz");
      return;
    }
    if (!canEnterStage(mapStages, progress.perfectRuns, teacher, stageId)) return;
    const next = startMapPractice(progress, stageId);
    if (next) update(next, "quiz");
  }

  function logLiveQuestion(nextRun: Run, questionId: string) {
    const userId = account.userId;
    if (!userId) return;
    const event = eventForQuestion(nextRun, questionId);
    if (event) queueErrorLogEvent(userId, event);
  }

  function handleQuizChange(nextRun: Run) {
    // Single-item runs (map Practice, logbook retry) lock the pick the moment
    // the student taps a choice. Log that answer immediately; do not wait for
    // Next or Map, and do not mark the run.
    if (isMapPracticeRun(nextRun) || nextRun.entry === "logbook") {
      const id = nextRun.ids[nextRun.index] ?? nextRun.ids[0];
      if (id !== undefined) {
        const prevPick = run?.picks[id];
        const nextPick = nextRun.picks[id];
        if (nextPick !== undefined && nextPick !== prevPick) logLiveQuestion(nextRun, id);
      }
    }
    update({ ...progress, run: nextRun });
  }

  function handleRetry(row: ErrorLogRow) {
    const next = startLogbookRetry(progress, row.question_id, row.stage_id);
    if (next) update(next, "quiz");
  }

  return (
    <div
      className={`app screen-${
        screen === "school" ? "school" : screen === "logbook" ? "logbook" : studentScreen
      }`}
    >
        <header className="top">
          <div>
            <p className="eyebrow">HKDSE Mathematics · Paper 2</p>
            <h1>
              {screen === "school"
                ? "School progress"
                : screen === "logbook"
                  ? "Error logbook"
                  : studentScreen === "quiz"
                    ? run && run.entry === "logbook"
                      ? "Error logbook"
                      : run && practiceDrillEnabled(run.stage) && isPracticeDrillRun(run)
                        ? "Practice"
                        : "Stage run"
                    : studentScreen === "result"
                      ? "Result"
                      : "Stage map"}
            </h1>
          </div>
          <div className="top-side">
            <AccountBar account={account} />
            {screen === "school" || screen === "logbook" ? null : (
              <p className="progress-pill" aria-label={`${clearedCount} of ${mapStages.length} stages starred`}>
                ★ {clearedCount} / {mapStages.length}
              </p>
            )}
          </div>
        </header>

      {screen === "school" && teacher ? (
        <SchoolProgress
          onBack={() => setScreen("map")}
          onOpenLogbook={(student) => {
            setLogbookStudent(student);
            setScreen("logbook");
          }}
        />
      ) : null}

      {screen === "logbook" ? (
        teacher && logbookStudent ? (
          <ErrorLogbook
            userId={logbookStudent.id}
            studentName={logbookStudent.name}
            readOnly
            onBack={() => {
              setLogbookStudent(null);
              setScreen("school");
            }}
          />
        ) : signedIn && account.userId ? (
          <ErrorLogbook
            userId={account.userId}
            readOnly={false}
            onBack={() => setScreen("map")}
            onRetry={handleRetry}
          />
        ) : null
      ) : null}

      {studentScreen === "map" ? (
        <StageMap
          progress={progress}
          teacher={teacher}
          accountConfigured={account.configured}
          onOpenSchool={() => setScreen("school")}
          onOpenLogbook={() => setScreen("logbook")}
          onOpen={openStage}
          onPractice={beginMapPractice}
          onResume={() => setScreen(run?.marked ? "result" : "quiz")}
          confirmReset={confirmReset}
          onAskReset={() => setConfirmReset(true)}
          onCancelReset={() => setConfirmReset(false)}
          onReset={() => {
            void account
              .reset()
              .then(() => {
                setScreen("map");
                setConfirmReset(false);
              })
              .catch(() => {
                setConfirmReset(false);
              });
          }}
          signedIn={signedIn}
        />
      ) : null}

      {studentScreen === "quiz" && run ? (
        <Quiz
          run={run}
          onChange={handleQuizChange}
          onHome={() => setScreen("map")}
          onBackToLogbook={() => setScreen("logbook")}
          onNextMapPractice={() => {
            const next = advanceMapPractice(progress);
            if (next) update(next);
          }}
          onMarked={(nextRun) => {
            const stamped = nextRun.clientId
              ? nextRun
              : { ...nextRun, clientId: crypto.randomUUID() };
            const result = scoreRun(stamped);
            const mapPractice = isMapPracticeRun(stamped);
            const withStar = mapPractice
              ? progress
              : grantPerfectRun(progress, stamped, result.correct, result.total);
            // Walk every item in the marked run: wrong upserts an open miss,
            // correct + existing row marks it corrected.
            const userId = account.userId;
            if (userId) {
              for (const event of eventsForRun(stamped)) {
                queueErrorLogEvent(userId, event);
              }
            }
            update(
              {
                ...withStar,
                run: stamped,
                last: {
                  ...progress.last,
                  [stamped.stage]: {
                    correct: result.correct,
                    total: result.total,
                    mode: stamped.mode,
                    source: stamped.source,
                    at: new Date().toISOString(),
                  },
                },
              },
              "result",
            );
          }}
        />
      ) : null}

      {studentScreen === "result" && run?.marked ? (
        <Result
          run={run}
          perfects={perfectCount(progress.perfectRuns, run.stage)}
          onHome={() => setScreen("map")}
          onRetry={() => {
            const next = startRun(progress, run.stage, "stage");
            if (next) update(next, "quiz");
          }}
          onDrill={beginDrill}
          signedIn={signedIn}
        />
      ) : null}
    </div>
  );
}

function StageMap({
  progress,
  teacher,
  accountConfigured,
  onOpenSchool,
  onOpenLogbook,
  onOpen,
  onPractice,
  onResume,
  confirmReset,
  onAskReset,
  onCancelReset,
  onReset,
  signedIn,
}: {
  progress: Progress;
  teacher: boolean;
  accountConfigured: boolean;
  onOpenSchool: () => void;
  onOpenLogbook: () => void;
  onOpen: (stageId: string) => void;
  onPractice: (stageId: string) => void;
  onResume: () => void;
  confirmReset: boolean;
  onAskReset: () => void;
  onCancelReset: () => void;
  onReset: () => void;
  signedIn: boolean;
}) {
  const run = progress.run;
  const practiceNote = enabledPracticeNote();
  return (
    <main className="map">
      {teacher ? (
        <button type="button" className="school-entry" onClick={onOpenSchool}>
          School progress
        </button>
      ) : null}
      {accountConfigured ? (
        signedIn ? (
          <button type="button" className="logbook-entry" onClick={onOpenLogbook}>
            Error logbook
          </button>
        ) : (
          <p className="note logbook-note">Sign in to save your error logbook.</p>
        )
      ) : null}
      {/* The student lede follows BAND_UNLOCK_ENABLED: pick-any-stage by
          default, unlock wording only while the flag is on. */}
      <p className="lede">
        {teacher || !BAND_UNLOCK_ENABLED ? (
          <>Pick any stage. You can open any stage. 👋</>
        ) : (
          <>Finish each band to unlock the next. 👋 Star every Easy stage to open Medium, then every Medium stage to open Hard.</>
        )}
        <br />
        📝 Up to 5 real DSE questions, warming up Easy → Medium → untagged → Hard.
        <br />
        ⭐ A star is two perfect stage runs. They need not be consecutive, and a miss keeps the perfects you already have.
        {practiceNote ? (
          <>
            <br />
            {practiceNote}
          </>
        ) : null}
      </p>
      <p className="note source-credit">
        Disclaimer: DSE Worked solutions are adapted from{" "}
        <a href={solutionAttribution.home} target="_blank" rel="noopener noreferrer">
          mathseasy.hk
        </a>{" "}
        ({solutionAttribution.author}).
      </p>
      {run && isStudentStage(run.stage) && run.entry !== "logbook" && (practiceDrillEnabled(run.stage) || !isPracticeDrillRun(run)) ? (
        <button className="resume" type="button" onClick={onResume}>
          {run.marked ? "Review" : "Continue"} {stageById(run.stage)?.id} ·{" "}
          {run.source === "generated"
            ? "practice drill"
            : run.mode === "drill"
              ? "drill"
              : "stage run"}
        </button>
      ) : null}
      <HoneycombMap
        stages={mapStages}
        perfectRuns={progress.perfectRuns}
        teacher={teacher}
        onOpen={onOpen}
        onPractice={onPractice}
      />
      <p className="note">
        J6 is not in this bank, so it is not on the map. A stage with no tagged
        facility percentage sits in Untagged, after Hard. The average uses
        tagged questions only. One perfect run shows 1/2 on the hex. The second
        perfect run replaces that with a star.
      </p>

      <footer className="reset">
        {confirmReset ? (
          <div className="reset-row">
            <p>
              {signedIn
                ? "Clear saved progress for this account?"
                : "Clear saved progress on this iPad?"}
            </p>
            <button type="button" className="ghost" onClick={onCancelReset}>
              Keep it
            </button>
            <button type="button" className="danger" onClick={onReset}>
              Reset
            </button>
          </div>
        ) : (
          <button type="button" className="texty" onClick={onAskReset}>
            {signedIn ? "Reset saved progress" : "Reset this iPad"}
          </button>
        )}
      </footer>
    </main>
  );
}

function Quiz({
  run,
  onChange,
  onHome,
  onBackToLogbook,
  onNextMapPractice,
  onMarked,
}: {
  run: Run;
  onChange: (run: Run) => void;
  onHome: () => void;
  onBackToLogbook: () => void;
  onNextMapPractice: () => void;
  onMarked: (run: Run) => void;
}) {
  const items = useMemo(
    () =>
      run.ids
        .map((id) => questionById(id))
        .filter((q): q is Question => Boolean(q)),
    [run.ids],
  );
  const question = items[run.index];
  const stage = stageById(run.stage);
  const answered = items.filter((item) => run.picks[item.id]).length;
  if (!question || !stage) return null;
  const pick = run.picks[question.id];
  const mapPractice = isMapPracticeRun(run);
  const logbook = run.entry === "logbook";
  const revealed = (mapPractice || logbook) && pick !== undefined;
  const key = paperAnswer(question, choiceOrder(run, question.id));

  function choose(letter: Choice) {
    onChange({
      ...run,
      picks: { ...run.picks, [question.id]: letter },
    });
  }

  return (
    <main className="quiz">
      <div className="quiz-bar">
        <button type="button" className="ghost" onClick={onHome}>
          Map
        </button>
        <QuestionTimer
          key={`${run.index}:${question.id}`}
          resetKey={`${run.index}:${question.id}`}
        />
        <p className="quiz-progress">
          {logbook ? (
            "Error logbook"
          ) : mapPractice ? (
            "Practice"
          ) : practiceDrillEnabled(run.stage) && run.source === "generated" ? (
            "Practice"
          ) : practiceDrillEnabled(run.stage) && run.mode === "drill" ? (
            "Drill"
          ) : (
            "Stage"
          )}
          {mapPractice || logbook ? null : (
            <>
              {" "}
              · {run.index + 1}/{items.length}
              <span>
                {" "}
                · {answered}/{items.length} answered
              </span>
            </>
          )}
        </p>
      </div>
      <p className="stage-name">
        {stage.id} · {stage.title}
      </p>
      {run.mode === "stage" && !logbook ? <p className="warmup-hint">Warm-up: Easy → Hard</p> : null}
      {!logbook && practiceDrillEnabled(run.stage) && run.source === "generated" ? (
        <p className="warmup-hint">{practiceHint(run, question.id)}</p>
      ) : null}
      <article className="question-card">
        {practiceDrillEnabled(run.stage) && question.generated ? (
          <p className="source">
            {question.difficulty !== "unknown" ? (
              <DifficultyChip difficulty={question.difficulty} />
            ) : null}
            <span>Generated practice · not a past paper</span>
          </p>
        ) : (
          <p className="source">
            <DifficultyChip difficulty={question.difficulty} />
            <span>{question.sourceTag}</span>
          </p>
        )}
        {question.figureSpec ? <J18Figure spec={question.figureSpec} /> : null}
        <MathView text={question.stem} />
      </article>
      <div className="choices" role="listbox" aria-label="Choices">
        {CHOICES.map((letter, index) => {
          const bankLetter = choiceOrder(run, question.id)[index];
          const selected = pick === letter;
          return (
            <button
              key={letter}
              type="button"
              role="option"
              aria-selected={selected}
              className={selected ? "choice selected" : "choice"}
              disabled={revealed}
              onClick={() => choose(letter)}
            >
              <span className="letter">{letter}</span>
              <MathView text={question.choices[bankLetter]} />
            </button>
          );
        })}
      </div>
      {revealed ? (
        <section className="solution" aria-label="Answer">
          <p className="verdict">
            Your answer {pick} · key {key}
          </p>
          {question.generated ? <PracticeWorking question={question} /> : null}
        </section>
      ) : null}
      {mapPractice || logbook ? (
        revealed ? (
          <div className="quiz-nav">
            <button type="button" className="ghost" onClick={onHome}>
              Map
            </button>
            {logbook ? (
              <button type="button" className="primary" onClick={onBackToLogbook}>
                Back to logbook
              </button>
            ) : (
              <button type="button" className="primary" onClick={onNextMapPractice}>
                Next
              </button>
            )}
          </div>
        ) : null
      ) : (
        <div className="quiz-nav">
          <button
            type="button"
            className="ghost"
            disabled={run.index === 0}
            onClick={() => onChange({ ...run, index: run.index - 1 })}
          >
            Previous
          </button>
          {run.index < items.length - 1 ? (
            <button
              type="button"
              className="primary"
              onClick={() => onChange({ ...run, index: run.index + 1 })}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              className="primary"
              disabled={answered < items.length}
              onClick={() => onMarked({ ...run, marked: true })}
            >
              Mark paper
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function Result({
  run,
  perfects,
  onHome,
  onRetry,
  onDrill,
  signedIn,
}: {
  run: Run;
  perfects: number;
  onHome: () => void;
  onRetry: () => void;
  onDrill: () => void;
  signedIn: boolean;
}) {
  const items = run.ids
    .map((id) => questionById(id))
    .filter((q): q is Question => Boolean(q));
  const correct = items.filter((q) => pickIsCorrect(run, q)).length;
  const perfect = correct === items.length && items.length > 0;
  const stage = stageById(run.stage);
  const already = perfect ? Math.max(0, perfects - 1) : perfects;
  const justStarred = stageClearedBy(run, correct, items.length, already);
  const halfway = perfect && run.mode === "stage" && run.source !== "generated" && perfects === 1;
  const drillOn = practiceDrillEnabled(run.stage);
  const practice = drillOn && run.source === "generated";
  const mapPractice = isMapPracticeRun(run);
  const offer = drillOn && run.mode === "stage" ? remedialOffer(run) : null;
  const canPractice = Boolean(offer && offer.mapped > 0 && !perfect);
  const shuffled = Boolean(run.optionOrders && Object.keys(run.optionOrders).length > 0);
  const stagePaper = run.mode === "stage" && run.source !== "generated";
  const lede = justStarred
    ? `${stage?.title} has its star${signedIn ? " and is saved to your account." : " on this iPad."}`
    : halfway
      ? "One perfect paper is saved. One more perfect stage run gives this stage its star. A miss in between is fine."
      : stagePaper && perfects >= 2
        ? `${stage?.title} already has its star. You can run it again whenever you want.`
        : stagePaper && perfects === 1
          ? "This paper was not perfect. You still have 1 of 2 perfect runs. A miss does not remove it."
          : stagePaper && canPractice
            ? "The stage stays open. Practice two questions for each miss, then retry the stage for a perfect paper."
            : stagePaper || !drillOn
              ? "The stage stays open. Retry it for another perfect-paper attempt."
              : "A practice drill does not star the stage. Retry the stage when you want another perfect-paper attempt.";

  return (
    <main className="result">
      <header className={perfect ? "result-summary perfect" : "result-summary mixed"}>
        <p className="eyebrow">
          {stage?.id} ·{" "}
          {practice
            ? "Practice drill"
            : drillOn && run.mode === "drill"
              ? "Drill"
              : "Stage run"}
        </p>
        <h2>
          <span className="score">
            {correct}/{items.length}
          </span>
          {justStarred
            ? " · star"
            : halfway
              ? " · 1/2"
              : perfect && practice
                ? " · practice complete"
                : perfect && drillOn && run.mode === "drill"
                  ? " · drill complete"
                  : ""}
        </h2>
        <p className="lede">{lede}</p>
      </header>
      {shuffled ? (
        <p className="shuffle-reminder" role="note">
          Options were shuffled for this run. A letter in the published marking scheme may not match the letter you tapped.
        </p>
      ) : null}
      <ol className="review">
        {items.map((question, index) => {
          const picked = run.picks[question.id];
          const key = paperAnswer(question, choiceOrder(run, question.id));
          const ok = picked === key;
          return (
            <li key={question.id} className={ok ? "ok" : "no"}>
              <header>
                <strong>
                  {index + 1}. {ok ? "Correct" : "Wrong"}
                </strong>
                {drillOn && question.generated ? (
                  <span className="review-meta">
                    {question.difficulty !== "unknown" ? (
                      <DifficultyChip difficulty={question.difficulty} />
                    ) : null}
                    Generated practice
                  </span>
                ) : (
                  <span className="review-meta">
                    <DifficultyChip difficulty={question.difficulty} />
                    {question.sourceTag}
                  </span>
                )}
              </header>
              {question.figureSpec ? <J18Figure spec={question.figureSpec} /> : null}
              <MathView text={question.stem} />
              <p className="verdict">
                Your answer {picked ?? "—"} · key {key}
                {question.facilityPct != null
                  ? ` · ${question.facilityPct}% of candidates`
                  : ""}
              </p>
              {offer != null && offer.unmappedBankIds.includes(question.id) ? (
                <p className="drill-unmatched" role="note">
                  No mapped practice for this miss yet, so its 2 practice questions are skipped.
                  Teaching App will ask DSE Math Check and Weekly Question Generator to match this stem.
                </p>
              ) : null}
              {drillOn && question.generated ? (
                <PracticeWorking question={question} />
              ) : ok ? null : (
                <WorkedSolutionView question={question} paperKey={key} shuffled={shuffled} />
              )}
            </li>
          );
        })}
      </ol>
      <div className="quiz-nav">
        <button type="button" className="ghost" onClick={onHome}>
          Map
        </button>
        {canPractice ? (
          <button type="button" className="primary" onClick={onDrill}>
            Practice the misses (2 each)
          </button>
        ) : mapPractice ? null : (
          <button type="button" className="primary" onClick={onRetry}>
            Retry stage
          </button>
        )}
      </div>
      {canPractice ? (
        <div className="quiz-nav second">
          <button type="button" className="ghost" onClick={onRetry}>
            Retry stage
          </button>
        </div>
      ) : null}
      {practice && run.unmatchedMisses && run.unmatchedMisses.length > 0 ? (
        <p className="drill-unmatched" role="note">
          {run.unmatchedMisses.length === 1
            ? "1 missed question had no mapped practice, so its 2 practice questions were skipped."
            : `${run.unmatchedMisses.length} missed questions had no mapped practice, so those practice questions were skipped.`}
        </p>
      ) : null}
      <p className="bank-note">
        {practice
          ? `${questionsFor(run.stage).length} real Paper 2 questions stay on the stage run. This drill is generated practice.`
          : `${questionsFor(run.stage).length} real Paper 2 questions in this stage.`}
      </p>
    </main>
  );
}
