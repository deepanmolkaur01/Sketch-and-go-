import React, {useMemo, useState} from 'react';
import {LocateFixed, Navigation, RotateCcw, WifiOff, ZoomIn, ZoomOut} from 'lucide-react';
import {
  BARCELONA_LANDMARKS,
  BARCELONA_LINES,
  Landmark,
  TripLeg,
  findLandmarkByNameOrId,
} from '../data/barcelona';

interface OfflineBarcelonaMapProps {
  currentLocation: string;
  tripLegs: TripLeg[];
  isOnline: boolean;
  studentMode: boolean;
  onRouteToLandmark: (landmark: Landmark) => void;
  onSetStartingPoint: (landmarkName: string) => void;
}

const LINE_POLYLINES: {code: string; points: string}[] = [
  // L1 Red: Espanya -> Universitat -> Catalunya -> Urquinaona -> Arc de Triomf -> Glories
  {code: 'L1', points: '224,464 356,372 400,325 444,342 492,312 598,266'},
  // L2 Purple: Montjuic/Parallel -> Universitat -> Passeig de Gracia -> Sagrada Familia
  {code: 'L2', points: '295,456 356,372 382,274 488,205 568,180'},
  // L3 Green: Camp Nou -> Espanya -> Liceu -> Catalunya -> Passeig de Gracia -> Diagonal -> Park Guell
  {code: 'L3', points: '112,332 224,464 388,404 400,325 382,274 368,235 350,112'},
  // L4 Yellow: Barceloneta -> Ciutadella -> Jaume I -> Urquinaona -> Passeig de Gracia -> Bunkers/Alfons X
  {code: 'L4', points: '545,468 525,356 432,388 444,342 382,274 430,88'},
  // L5 Blue: Camp Nou/Collblanc -> Espanya/Sants -> Diagonal -> Sagrada Familia -> Sant Pau -> Bunkers/Carmel
  {code: 'L5', points: '112,332 212,360 368,235 488,205 528,164 430,88'},
  // FGC Green: Catalunya -> Diagonal -> Tibidabo
  {code: 'FGC', points: '400,325 368,235 268,162 168,84'},
];

export const OfflineBarcelonaMap: React.FC<OfflineBarcelonaMapProps> = ({
  currentLocation,
  tripLegs,
  isOnline,
  studentMode,
  onRouteToLandmark,
  onSetStartingPoint,
}) => {
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(
    () => findLandmarkByNameOrId(currentLocation) ?? BARCELONA_LANDMARKS[1]
  );
  const [activeLineFilter, setActiveLineFilter] = useState<string>('ALL');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({x: 0, y: 0});
  const [dragStart, setDragStart] = useState<{x: number; y: number} | null>(null);

  const currentLandmark = useMemo(() => findLandmarkByNameOrId(currentLocation), [currentLocation]);

  // Build trip polyline points across confirmed legs
  const tripPathPoints = useMemo(() => {
    const pts: {x: number; y: number; name: string}[] = [];
    for (const leg of tripLegs) {
      const fromLm = findLandmarkByNameOrId(leg.fromName);
      const toLm = leg.landmarkId
        ? BARCELONA_LANDMARKS.find((l) => l.id === leg.landmarkId)
        : findLandmarkByNameOrId(leg.toName);
      if (fromLm && (pts.length === 0 || pts[pts.length - 1].name !== fromLm.name)) {
        pts.push({x: fromLm.mapX, y: fromLm.mapY, name: fromLm.name});
      }
      if (toLm) {
        pts.push({x: toLm.mapX, y: toLm.mapY, name: toLm.name});
      }
    }
    return pts;
  }, [tripLegs]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-pin="true"]')) return;
    setDragStart({x: e.clientX - pan.x, y: e.clientY - pan.y});
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStart) return;
    setPan({
      x: Math.max(-220, Math.min(220, e.clientX - dragStart.x)),
      y: Math.max(-180, Math.min(180, e.clientY - dragStart.y)),
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const resetView = () => {
    setZoom(1);
    setPan({x: 0, y: 0});
  };

  const filteredLandmarks = useMemo(() => {
    return BARCELONA_LANDMARKS.filter((lm) => {
      const lineOk = activeLineFilter === 'ALL' || lm.lines.includes(activeLineFilter);
      const studentOk = !studentMode || lm.freeOrCheap;
      return lineOk && studentOk;
    });
  }, [activeLineFilter, studentMode]);

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Offline Barcelona Transit Map
            </h2>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                <WifiOff className="h-3.5 w-3.5" />
                Offline ready
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Cached vector map · Tap any landmark pin to route without data
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset map view"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Line filter bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-3 py-2">
        <button
          type="button"
          onClick={() => setActiveLineFilter('ALL')}
          className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeLineFilter === 'ALL'
              ? 'bg-[#0F4C81] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
          }`}
        >
          All Lines
        </button>
        {(['L1', 'L2', 'L3', 'L4', 'L5', 'FGC'] as const).map((code) => {
          const line = BARCELONA_LINES[code];
          const active = activeLineFilter === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setActiveLineFilter(active ? 'ALL' : code)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'ring-2 ring-slate-900 ring-offset-1'
                  : 'opacity-90 hover:opacity-100'
              }`}
              style={{backgroundColor: line.color, color: line.textColor}}
            >
              {code}
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Map */}
      <div className="relative h-[340px] sm:h-[390px] w-full overflow-hidden bg-[#F4F7FA]">
        <svg
          viewBox="0 0 800 600"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{touchAction: 'none'}}
          className="h-full w-full cursor-grab active:cursor-grabbing select-none"
        >
          <g transform={`translate(${400 + pan.x}, ${300 + pan.y}) scale(${zoom}) translate(-400, -300)`}>
            {/* Landmass base */}
            <rect x="-200" y="-200" width="1200" height="1000" fill="#F8FAFC" />

            {/* Mediterranean Sea coastline (bottom-right) */}
            <path
              d="M 280,600 L 420,530 L 535,485 L 610,410 L 720,310 L 850,210 L 950,210 L 950,700 L 280,700 Z"
              fill="#DCEEFB"
              stroke="#93C5FD"
              strokeWidth="2"
            />
            <text x="655" y="495" fill="#1D4ED8" fontSize="14" fontWeight="600" opacity="0.65">
              Mediterranean Sea
            </text>

            {/* Collserola mountain foothills (top-left) */}
            <path
              d="M -50,-50 L 420,-50 C 380,65 230,90 120,165 L -50,230 Z"
              fill="#E5F2E6"
              opacity="0.85"
            />
            <text x="45" y="48" fill="#15803D" fontSize="12" fontWeight="600" opacity="0.7">
              Collserola Hills
            </text>

            {/* Montjuic Green Hill */}
            <ellipse cx="220" cy="505" rx="95" ry="52" fill="#DCF2DE" stroke="#BBF7D0" strokeWidth="1.5" />
            <text x="180" y="538" fill="#166534" fontSize="11" fontWeight="600" opacity="0.8">
              Montjuïc Hill
            </text>

            {/* Parc de la Ciutadella */}
            <rect x="502" y="330" width="58" height="48" rx="10" fill="#D1FAE5" stroke="#86EFAC" strokeWidth="1.5" />

            {/* Eixample chamfered grid pattern */}
            <g stroke="#E2E8F0" strokeWidth="1" opacity="0.75">
              {[180, 215, 250, 285, 320].map((y) => (
                <line key={`h-${y}`} x1="250" y1={y} x2="575" y2={y} />
              ))}
              {[280, 325, 370, 415, 460, 505, 550].map((x) => (
                <line key={`v-${x}`} x1={x} y1="160" x2={x} y2="355" />
              ))}
              {/* Avinguda Diagonal */}
              <line x1="70" y1="315" x2="710" y2="215" stroke="#CBD5E1" strokeWidth="3.5" />
              {/* La Rambla */}
              <line x1="400" y1="325" x2="375" y2="455" stroke="#CBD5E1" strokeWidth="3" />
            </g>

            {/* Metro & FGC Schematic Lines */}
            {LINE_POLYLINES.map((line) => {
              const info = BARCELONA_LINES[line.code];
              const dimmed = activeLineFilter !== 'ALL' && activeLineFilter !== line.code;
              return (
                <polyline
                  key={line.code}
                  points={line.points}
                  fill="none"
                  stroke={info.color}
                  strokeWidth={dimmed ? 2.5 : 5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={dimmed ? 0.2 : 0.85}
                />
              );
            })}

            {/* Confirmed user trip route chain */}
            {tripPathPoints.length > 1 && (
              <polyline
                points={tripPathPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#0F172A"
                strokeWidth="3.5"
                strokeDasharray="7 6"
                strokeLinecap="round"
              />
            )}

            {/* Landmark Pins */}
            {filteredLandmarks.map((lm) => {
              const isCurrent = currentLandmark?.id === lm.id;
              const isSelected = selectedLandmark?.id === lm.id;
              const primaryLine = BARCELONA_LINES[lm.lines[0] ?? 'L3'];

              return (
                <g
                  key={lm.id}
                  data-pin="true"
                  onClick={() => setSelectedLandmark(lm)}
                  className="cursor-pointer"
                >
                  {isCurrent && (
                    <circle
                      cx={lm.mapX}
                      cy={lm.mapY}
                      r={16}
                      fill="#0F4C81"
                      opacity="0.18"
                    />
                  )}
                  <circle
                    cx={lm.mapX}
                    cy={lm.mapY}
                    r={isSelected || isCurrent ? 10 : 7.5}
                    fill={isCurrent ? '#0F4C81' : primaryLine?.color ?? '#334155'}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  {(isSelected || isCurrent || zoom >= 1.2 || lm.id === 'sagrada-familia' || lm.id === 'placa-catalunya' || lm.id === 'barceloneta' || lm.id === 'montjuic' || lm.id === 'camp-nou' || lm.id === 'park-guell') && (
                    <text
                      x={lm.mapX}
                      y={lm.mapY - 13}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#0F172A"
                      paintOrder="stroke"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    >
                      {lm.name}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Legend bottom-left */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 backdrop-blur-xs">
          <span>Blue halo: You are here</span>
          {tripPathPoints.length > 1 && <span> · Dashed: Your trip</span>}
        </div>
      </div>

      {/* Selected Landmark Inspector Drawer */}
      {selectedLandmark && (
        <div className="border-t border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                {selectedLandmark.district} · Station: {selectedLandmark.nearestStation}
              </div>
              <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                {selectedLandmark.name}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {selectedLandmark.lines.map((code) => {
                  const info = BARCELONA_LINES[code];
                  if (!info) return null;
                  return (
                    <span
                      key={code}
                      className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold"
                      style={{backgroundColor: info.color, color: info.textColor}}
                    >
                      {info.code}
                    </span>
                  );
                })}
                <span className="ml-1 text-xs text-slate-500">
                  {selectedLandmark.entryCostLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSetStartingPoint(selectedLandmark.name)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <LocateFixed className="h-4 w-4 text-[#0F4C81]" />
                <span>Set Start</span>
              </button>
              <button
                type="button"
                onClick={() => onRouteToLandmark(selectedLandmark)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F4C81] px-4 text-xs font-semibold text-white hover:bg-[#0c3d68] whitespace-nowrap shrink-0"
              >
                <Navigation className="h-4 w-4" />
                <span>{isOnline ? 'Route Here' : 'Route Offline'}</span>
              </button>
            </div>
          </div>

          {studentMode && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 border border-slate-100">
              <strong className="font-semibold text-[#0F4C81]">Student tip: </strong>
              {selectedLandmark.studentTip}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
