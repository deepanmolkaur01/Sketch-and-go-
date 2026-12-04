import React from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  GraduationCap,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  BARCELONA_LANDMARKS,
  Landmark,
  NEW_STUDENT_STARTER_ROUTE,
} from '../data/barcelona';

interface ModesPanelProps {
  studentMode: boolean;
  onToggleStudentMode: () => void;
  newcomerMode: boolean;
  onToggleNewcomerMode: () => void;
  autoReadAloud: boolean;
  onToggleAutoReadAloud: () => void;
  challengeMode: boolean;
  onToggleChallengeMode: () => void;
  challengeTarget: Landmark;
  hideChallengeTarget: boolean;
  onToggleHideChallengeTarget: () => void;
  onPickNewChallengeTarget: () => void;
  challengeGuess: string;
  onChangeChallengeGuess: (val: string) => void;
  challengeScore: {played: number; guessed: number};
  onJumpToLandmarkRoute: (landmark: Landmark) => void;
}

export const ModesPanel: React.FC<ModesPanelProps> = ({
  studentMode,
  onToggleStudentMode,
  newcomerMode,
  onToggleNewcomerMode,
  autoReadAloud,
  onToggleAutoReadAloud,
  challengeMode,
  onToggleChallengeMode,
  challengeTarget,
  hideChallengeTarget,
  onToggleHideChallengeTarget,
  onPickNewChallengeTarget,
  challengeGuess,
  onChangeChallengeGuess,
  challengeScore,
  onJumpToLandmarkRoute,
}) => {
  const starterLandmarks = NEW_STUDENT_STARTER_ROUTE.map((id) =>
    BARCELONA_LANDMARKS.find((l) => l.id === id)
  ).filter((l): l is Landmark => Boolean(l));

  return (
    <div className="space-y-4">
      {/* Mode toggles card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="font-display text-lg font-bold text-slate-900">Travel &amp; Play Modes</h2>
        <p className="mt-1 text-xs text-slate-500">
          Tailor directions for student budgets, arriving in Barcelona, or pass-and-play sketching.
        </p>

        <div className="mt-4 divide-y divide-slate-100">
          {/* Student Mode */}
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F4C81]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Student Budget Mode</p>
                <p className="text-xs text-slate-500">
                  Prioritizes free viewpoints, museum free hours, and student ticket tips.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={studentMode}
              onClick={onToggleStudentMode}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                studentMode ? 'bg-[#0F4C81]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  studentMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Newcomer Orientation Mode */}
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F4C81]">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Newcomer City Guide</p>
                <p className="text-xs text-slate-500">
                  Adds metro card tips (T-Jove / T-Casual) &amp; neighborhood orientation for new arrivals.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={newcomerMode}
              onClick={onToggleNewcomerMode}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                newcomerMode ? 'bg-[#0F4C81]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  newcomerMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Challenge Mode */}
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F4C81]">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Challenge Mode (Draw &amp; Guess)</p>
                <p className="text-xs text-slate-500">
                  Draw a secret landmark, pass the phone to a friend to guess, and let AI reveal &amp; route!
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={challengeMode}
              onClick={onToggleChallengeMode}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                challengeMode ? 'bg-[#0F4C81]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  challengeMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Auto Read Aloud */}
          <div className="flex items-center justify-between gap-4 pt-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F4C81]">
                <Volume2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Auto-Read Answers Aloud</p>
                <p className="text-xs text-slate-500">
                  Speak landmark matches &amp; transit directions automatically using voice synthesis.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoReadAloud}
              onClick={onToggleAutoReadAloud}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                autoReadAloud ? 'bg-[#0F4C81]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  autoReadAloud ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Challenge Mode Card */}
      {challengeMode && (
        <div className="rounded-2xl border border-[#0F4C81]/25 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900">
              Pass-and-Play Challenge
            </h3>
            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
              {challengeScore.guessed}/{challengeScore.played} guessed
            </span>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">Secret card to draw:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleHideChallengeTarget}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {hideChallengeTarget ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{hideChallengeTarget ? 'Reveal' : 'Hide'}</span>
                </button>
                <button
                  type="button"
                  onClick={onPickNewChallengeTarget}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>New Card</span>
                </button>
              </div>
            </div>

            {hideChallengeTarget ? (
              <p className="mt-2 text-sm font-semibold text-slate-600">
                Hidden so your friend can guess! Sketch it on the canvas, then pass them the phone.
              </p>
            ) : (
              <div className="mt-2">
                <p className="font-display text-lg font-bold text-[#0F4C81]">
                  {challengeTarget.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Hint: {challengeTarget.sketchHint}
                </p>
              </div>
            )}
          </div>

          <label className="mt-3 block text-xs font-semibold text-slate-700">
            Friend’s guess (type before tapping Identify &amp; Route)
            <input
              type="text"
              value={challengeGuess}
              onChange={(e) => onChangeChallengeGuess(e.target.value)}
              placeholder="e.g. Sagrada Família or Park Güell..."
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none"
            />
          </label>
        </div>
      )}

      {/* Student & Newcomer Starter Circuit */}
      {(studentMode || newcomerMode) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0F4C81]" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Free &amp; Cheap New-Student Circuit
            </h3>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Just arrived in Barcelona? Tap any stop below to jump straight to its transit route and student tips, or sketch them in order!
          </p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {starterLandmarks.map((lm, i) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => onJumpToLandmarkRoute(lm)}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-left hover:bg-slate-100"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {i + 1}. {lm.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{lm.entryCostLabel}</p>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#0F4C81] shrink-0">
                  {lm.lines[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
