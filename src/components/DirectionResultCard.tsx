import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Footprints,
  GraduationCap,
  HelpCircle,
  RefreshCw,
  Sparkles,
  TrainFront,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {BARCELONA_LINES, RecognitionResponse} from '../data/barcelona';

interface DirectionResultCardProps {
  result: RecognitionResponse;
  currentLocation: string;
  isSpeaking: boolean;
  isLoadingAlternative: boolean;
  onSpeak: () => void;
  onStopSpeak: () => void;
  onConfirmDestination: (landmarkName: string, landmarkId: string | null) => void;
  onChooseAlternative: (alternativeName: string, alternativeId: string | null) => void;
  onResetSketch: () => void;
}

export const DirectionResultCard: React.FC<DirectionResultCardProps> = ({
  result,
  currentLocation,
  isSpeaking,
  isLoadingAlternative,
  onSpeak,
  onStopSpeak,
  onConfirmDestination,
  onChooseAlternative,
  onResetSketch,
}) => {
  if (result.status === 'non_landmark') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Spotted: {result.landmarkName} · {result.landmarkCategory}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
              Not quite a Barcelona stop!
            </h3>
          </div>
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeak : onSpeak}
            aria-label={isSpeaking ? 'Stop reading aloud' : 'Read aloud'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
          >
            {isSpeaking ? <VolumeX className="h-5 w-5 text-[#0F4C81]" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {result.playfulResponse ||
            `I see "${result.landmarkName}" — lovely sketch, though not on the TMB Metro map! Try drawing Sagrada Família, Park Güell, or Barceloneta Beach.`}
        </p>

        <button
          type="button"
          onClick={onResetSketch}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F4C81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0c3d68]"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Sketch a Landmark</span>
        </button>
      </div>
    );
  }

  const directions = result.directions;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {result.isOfflineResult ? 'Offline Map Match' : 'AI Sketch Match'} · {result.landmarkCategory}
          </p>
          <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">
            {result.landmarkName}
          </h3>
        </div>

        <button
          type="button"
          onClick={isSpeaking ? onStopSpeak : onSpeak}
          aria-label={isSpeaking ? 'Stop reading aloud' : 'Read directions aloud'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
        >
          {isSpeaking ? <VolumeX className="h-5 w-5 text-[#0F4C81]" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      <p className="mt-2 text-sm text-slate-600">{result.confidenceNote}</p>

      {/* Uncertain disambiguation prompt */}
      {result.status === 'uncertain' && result.alternativeLandmark && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>Not 100% sure — which landmark did you mean?</span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onConfirmDestination(result.landmarkName, result.matchedLandmarkId)}
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-left text-xs font-semibold text-slate-900 hover:bg-amber-50"
            >
              <span className="truncate">Best guess: {result.landmarkName}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0F4C81]" />
            </button>
            <button
              type="button"
              disabled={isLoadingAlternative}
              onClick={() =>
                onChooseAlternative(result.alternativeLandmark!, result.alternativeLandmarkId ?? null)
              }
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              <span className="truncate">
                {isLoadingAlternative ? 'Updating route...' : `Or: ${result.alternativeLandmark}`}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            </button>
          </div>
        </div>
      )}

      {/* Directions breakdown */}
      {directions && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-500">
              From <strong className="text-slate-800">{currentLocation}</strong>
            </div>
            <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#0F4C81] tabular-nums">
              <Clock className="h-4 w-4" />
              <span>~{directions.estimatedMinutes} min</span>
            </div>
          </div>

          <p className="mt-2 text-sm font-medium leading-relaxed text-slate-800">
            {directions.summary}
          </p>

          {/* Transit steps */}
          <ol className="mt-3.5 space-y-2.5">
            {directions.steps.map((step, idx) => {
              const fallbackLine =
                step.lineCode && BARCELONA_LINES[step.lineCode.toUpperCase()]
                  ? BARCELONA_LINES[step.lineCode.toUpperCase()]
                  : null;
              const badgeColor =
                step.lineColor ||
                fallbackLine?.color ||
                (step.transportType === 'walk'
                  ? BARCELONA_LINES.WALK.color
                  : step.transportType === 'bus'
                    ? BARCELONA_LINES.BUS.color
                    : step.transportType === 'fgc'
                      ? BARCELONA_LINES.FGC.color
                      : '#0F4C81');
              const badgeTextColor =
                step.lineCode?.toUpperCase() === 'L4' ? '#111827' : '#FFFFFF';
              const badgeLabel =
                step.lineCode ||
                (step.transportType === 'walk'
                  ? 'Walk'
                  : step.transportType === 'fgc'
                    ? 'FGC'
                    : step.transportType === 'bus'
                      ? 'Bus'
                      : 'Metro');

              return (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 border border-slate-100"
                >
                  <span
                    className="inline-flex min-w-[44px] items-center justify-center gap-1 rounded-lg px-2 py-1 font-mono text-xs font-bold shrink-0"
                    style={{backgroundColor: badgeColor, color: badgeTextColor}}
                  >
                    {step.transportType === 'walk' ? (
                      <Footprints className="h-3.5 w-3.5" />
                    ) : (
                      <TrainFront className="h-3.5 w-3.5" />
                    )}
                    <span>{badgeLabel}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug text-slate-800">{step.instruction}</p>
                    {(step.durationMinutes || step.stopsCount) && (
                      <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                        {step.stopsCount ? `${step.stopsCount} stops` : ''}
                        {step.stopsCount && step.durationMinutes ? ' · ' : ''}
                        {step.durationMinutes ? `${step.durationMinutes} min` : ''}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Student / Newcomer Tip */}
          {directions.studentTip && (
            <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <GraduationCap className="h-4 w-4 shrink-0 text-[#0F4C81] mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900">Student &amp; Newcomer Tip: </span>
                {directions.studentTip}
              </div>
            </div>
          )}

          {/* Honesty / Uncertainty Note */}
          {directions.uncertaintyNote && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <span>{directions.uncertaintyNote}</span>
            </div>
          )}

          {/* Mandatory AI Disclaimer */}
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Routes are AI suggestions — check live departures on the <strong>TMB App</strong> or{' '}
            <strong>Google Maps</strong> before travelling.
          </p>

          {/* Primary Confirm CTA */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirmDestination(result.landmarkName, result.matchedLandmarkId)}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0c3d68] active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm Stop &amp; Continue From Here</span>
            </button>

            <button
              type="button"
              onClick={onResetSketch}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>Retry Sketch</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
