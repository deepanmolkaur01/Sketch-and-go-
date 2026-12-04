import React, {useState} from 'react';
import {Check, Clock, Copy, Flag, MapPin, RotateCcw, Route, Trash2} from 'lucide-react';
import {BARCELONA_LINES, TripLeg} from '../data/barcelona';

interface TripChainPanelProps {
  startingPoint: string;
  currentLocation: string;
  legs: TripLeg[];
  showSummaryModal: boolean;
  onOpenSummary: () => void;
  onCloseSummary: () => void;
  onRemoveLastLeg: () => void;
  onResetTrip: () => void;
}

export const TripChainPanel: React.FC<TripChainPanelProps> = ({
  startingPoint,
  currentLocation,
  legs,
  showSummaryModal,
  onOpenSummary,
  onCloseSummary,
  onRemoveLastLeg,
  onResetTrip,
}) => {
  const [copied, setCopied] = useState(false);

  const totalMinutes = legs.reduce((sum, leg) => sum + (leg.directions.estimatedMinutes || 0), 0);

  const uniqueLines = Array.from(
    new Set(
      legs.flatMap((leg) =>
        leg.directions.steps
          .map((s) => s.lineCode)
          .filter((code): code is string => Boolean(code && code.toLowerCase() !== 'walk'))
      )
    )
  );

  const handleCopyItinerary = async () => {
    const linesText = [
      `Sketch & Go Barcelona — Trip Route (${legs.length} legs, ~${totalMinutes} min total)`,
      `Start: ${startingPoint}`,
      ...legs.map(
        (leg, i) =>
          `${i + 1}. ${leg.fromName} → ${leg.toName} (${leg.directions.estimatedMinutes} min): ${leg.directions.summary}`
      ),
      '',
      'Note: AI route suggestions — verify schedules on TMB App or Google Maps before travelling.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(linesText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in some contexts
    }
  };

  return (
    <>
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Your Barcelona Trip</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {legs.length} {legs.length === 1 ? 'leg' : 'legs'} · ~{totalMinutes} min total
            </p>
          </div>

          {legs.length > 0 && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F4C81] px-3.5 text-xs font-semibold text-white hover:bg-[#0c3d68] whitespace-nowrap shrink-0"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Summary</span>
            </button>
          )}
        </div>

        {/* Current Position Banner */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-4 w-4 shrink-0 text-[#0F4C81]" />
            <span className="truncate text-slate-600">
              Current stop: <strong className="text-slate-900">{currentLocation}</strong>
            </span>
          </div>
          {legs.length > 0 && (
            <button
              type="button"
              onClick={onRemoveLastLeg}
              title="Undo last confirmed stop"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Undo leg</span>
            </button>
          )}
        </div>

        {/* Legs list */}
        {legs.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Route className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No legs chained yet</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Sketch or upload a landmark, then confirm it to start chaining your Barcelona transit adventure.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-slate-100">
            {legs.map((leg, index) => {
              const transitChips = Array.from(
                new Set(
                  leg.directions.steps
                    .map((s) => s.lineCode)
                    .filter((c): c is string => Boolean(c))
                )
              );

              return (
                <li key={leg.id} className="flex items-start gap-3 px-4 py-3.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-xs font-bold text-white tabular-nums">
                    {index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {leg.toName}
                      </p>
                      <span className="font-mono text-xs font-semibold text-[#0F4C81] tabular-nums shrink-0">
                        {leg.directions.estimatedMinutes} min
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      From {leg.fromName}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {transitChips.map((code) => {
                        const info = BARCELONA_LINES[code.toUpperCase()] ?? null;
                        return (
                          <span
                            key={code}
                            className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
                            style={{
                              backgroundColor: info?.color ?? '#0F4C81',
                              color: info?.textColor ?? '#FFFFFF',
                            }}
                          >
                            {code}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  {leg.sketchDataUrl && (
                    <img
                      src={leg.sketchDataUrl}
                      alt={`Sketch of ${leg.toName}`}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {legs.length > 0 && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
            <button
              type="button"
              onClick={onResetTrip}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Trip</span>
            </button>
            <button
              type="button"
              onClick={onOpenSummary}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <span>Finish &amp; View Summary</span>
            </button>
          </div>
        )}
      </div>

      {/* Final Route Summary Modal */}
      {showSummaryModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Full Route Summary</p>
                <h3 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
                  Your Barcelona Chain
                </h3>
              </div>
              <button
                type="button"
                onClick={onCloseSummary}
                className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            {/* Key stats */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Stops Visited</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {legs.length + 1}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Travel Time</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-[#0F4C81] tabular-nums">
                  ~{totalMinutes}m
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Lines Used</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {uniqueLines.length || 'Walk'}
                </p>
              </div>
            </div>

            {/* Complete chain */}
            <ol className="mt-5 space-y-3">
              <li className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0F4C81] text-[11px] font-bold text-white">
                  S
                </span>
                <span>Start: {startingPoint}</span>
              </li>
              {legs.map((leg, idx) => (
                <li
                  key={leg.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {idx + 1}. {leg.toName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0F4C81] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {leg.directions.estimatedMinutes} min
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {leg.directions.summary}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-4 text-xs text-slate-500">
              Remember: Routes are AI suggestions — check live departures on the TMB App or Google Maps before travelling.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyItinerary}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-4 text-sm font-semibold text-white hover:bg-[#0c3d68]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied Route' : 'Copy Full Route'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetTrip();
                  onCloseSummary();
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>New Trip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
