import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Compass,
  Flag,
  Gamepad2,
  GraduationCap,
  Map as MapIcon,
  MapPin,
  PenTool,
  Route,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import {
  BARCELONA_LANDMARKS,
  Landmark,
  RecognitionResponse,
  TripLeg,
  computeOfflineDirections,
  findLandmarkByNameOrId,
} from './data/barcelona';
import {useOnlineStatus} from './hooks/usePWA';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SketchCanvas, SketchCanvasHandle} from './components/SketchCanvas';
import {OfflineBarcelonaMap} from './components/OfflineBarcelonaMap';
import {DirectionResultCard} from './components/DirectionResultCard';
import {TripChainPanel} from './components/TripChainPanel';
import {ModesPanel} from './components/ModesPanel';

type ActiveTab = 'sketch' | 'map' | 'trip' | 'modes';

const QUICK_STARTS = [
  'Plaça de Catalunya',
  'Sagrada Família',
  'Passeig de Gràcia',
  'Barceloneta Beach',
  'Montjuïc & Magic Fountain',
  'Arc de Triomf',
  'Sants Estació',
];

const STORAGE_KEY = 'sketch-go-barcelona-state-v1';

interface SavedState {
  startingPoint: string;
  currentLocation: string;
  legs: TripLeg[];
  studentMode: boolean;
  newcomerMode: boolean;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const canvasRef = useRef<SketchCanvasHandle | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('sketch');
  const [startingPoint, setStartingPoint] = useState('Plaça de Catalunya');
  const [currentLocation, setCurrentLocation] = useState('Plaça de Catalunya');
  const [customStartInput, setCustomStartInput] = useState('Plaça de Catalunya');
  const [isEditingStart, setIsEditingStart] = useState(false);

  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [studentMode, setStudentMode] = useState(false);
  const [newcomerMode, setNewcomerMode] = useState(false);
  const [autoReadAloud, setAutoReadAloud] = useState(false);

  // Challenge Mode state
  const [challengeMode, setChallengeMode] = useState(false);
  const [challengeTarget, setChallengeTarget] = useState<Landmark>(
    () => BARCELONA_LANDMARKS[1] // Sagrada Familia
  );
  const [hideChallengeTarget, setHideChallengeTarget] = useState(false);
  const [challengeGuess, setChallengeGuess] = useState('');
  const [challengeScore, setChallengeScore] = useState({played: 0, guessed: 0});
  const [challengeBannerResult, setChallengeBannerResult] = useState<string | null>(null);

  // AI Recognition & Directions state
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [isLoadingAlternative, setIsLoadingAlternative] = useState(false);
  const [result, setResult] = useState<RecognitionResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSketchDataUrl, setLastSketchDataUrl] = useState<string | undefined>(undefined);
  const [showOfflineQuickPick, setShowOfflineQuickPick] = useState(false);

  // Summary modal & speech state
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Hydrate persisted trip state
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      if (parsed.startingPoint) setStartingPoint(parsed.startingPoint);
      if (parsed.currentLocation) {
        setCurrentLocation(parsed.currentLocation);
        setCustomStartInput(parsed.currentLocation);
      }
      if (Array.isArray(parsed.legs)) setLegs(parsed.legs);
      if (typeof parsed.studentMode === 'boolean') setStudentMode(parsed.studentMode);
      if (typeof parsed.newcomerMode === 'boolean') setNewcomerMode(parsed.newcomerMode);
    } catch {
      // Ignore corrupt storage
    }
  }, []);

  // Persist trip state
  useEffect(() => {
    try {
      const payload: SavedState = {
        startingPoint,
        currentLocation,
        legs,
        studentMode,
        newcomerMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [startingPoint, currentLocation, legs, studentMode, newcomerMode]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakResponse = useCallback(
    (res: RecognitionResponse) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      let speechText = '';
      if (res.status === 'non_landmark') {
        speechText =
          res.playfulResponse ||
          `I spotted ${res.landmarkName}, which is not a Barcelona landmark. Try sketching a monument!`;
      } else if (res.directions) {
        const stepsText = res.directions.steps.map((s) => s.instruction).join(' ');
        speechText = `${res.landmarkName}. ${res.directions.summary} Estimated time: ${res.directions.estimatedMinutes} minutes. ${stepsText}`;
      } else {
        speechText = res.landmarkName;
      }

      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.lang = 'en-GB';
      utterance.rate = 1.02;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  useEffect(() => {
    return () => stopSpeaking();
  }, [stopSpeaking]);

  const handleSelectStartingPoint = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (legs.length === 0) {
      setStartingPoint(trimmed);
    }
    setCurrentLocation(trimmed);
    setCustomStartInput(trimmed);
    setIsEditingStart(false);
    setResult(null);
  };

  const handlePickNewChallengeTarget = () => {
    const pool = BARCELONA_LANDMARKS.filter((l) => l.id !== challengeTarget.id);
    const next = pool[Math.floor(Math.random() * pool.length)] ?? BARCELONA_LANDMARKS[0];
    setChallengeTarget(next);
    setChallengeGuess('');
    setChallengeBannerResult(null);
    setHideChallengeTarget(false);
  };

  const handleIdentifySketch = async () => {
    setErrorMsg(null);
    setChallengeBannerResult(null);
    setShowOfflineQuickPick(false);
    stopSpeaking();

    const exported = canvasRef.current?.exportImage();
    if (!exported) {
      setErrorMsg('Draw a landmark or upload a photo first.');
      return;
    }

    setLastSketchDataUrl(exported.base64);

    if (!isOnline) {
      setShowOfflineQuickPick(true);
      setErrorMsg(
        'You are currently offline. Pick the landmark you drew below or tap any pin on the Offline Map for instant cached directions.'
      );
      return;
    }

    setIsRecognizing(true);
    try {
      const response = await fetch('/api/recognize', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          imageBase64: exported.base64,
          mimeType: exported.mimeType,
          currentLocation,
          studentMode,
          newcomerMode,
          challengeTarget: challengeMode ? challengeTarget.name : '',
          challengeGuess: challengeMode ? challengeGuess : '',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not recognize the drawing.');
      }

      const typedResult = data as RecognitionResponse;
      setResult(typedResult);

      if (challengeMode && typedResult.status !== 'non_landmark') {
        const friendGuessedRight =
          challengeGuess.trim().length > 2 &&
          (challengeTarget.name.toLowerCase().includes(challengeGuess.trim().toLowerCase()) ||
            challengeGuess.trim().toLowerCase().includes(challengeTarget.name.toLowerCase().split(' ')[0]));
        setChallengeScore((prev) => ({
          played: prev.played + 1,
          guessed: prev.guessed + (friendGuessedRight ? 1 : 0),
        }));
        setChallengeBannerResult(
          friendGuessedRight
            ? `Nice! Your friend guessed "${challengeGuess}" and AI spotted ${typedResult.landmarkName}.`
            : `Target was ${challengeTarget.name} — AI spotted ${typedResult.landmarkName}.`
        );
      }

      if (autoReadAloud) {
        speakResponse(typedResult);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMsg(msg);
      if (!navigator.onLine) {
        setShowOfflineQuickPick(true);
      }
    } finally {
      setIsRecognizing(false);
    }
  };

  const handleChooseAlternative = async (altName: string, altId: string | null) => {
    setErrorMsg(null);
    stopSpeaking();

    const matchedOffline =
      (altId ? BARCELONA_LANDMARKS.find((l) => l.id === altId) : undefined) ??
      findLandmarkByNameOrId(altName);

    if (!isOnline && matchedOffline) {
      const offlineDirs = computeOfflineDirections(
        currentLocation,
        matchedOffline,
        studentMode || newcomerMode
      );
      const nextRes: RecognitionResponse = {
        status: 'recognized',
        landmarkName: matchedOffline.name,
        landmarkCategory: matchedOffline.category,
        confidenceNote: `Switched to ${matchedOffline.name} using offline transit routing.`,
        alternativeLandmark: null,
        playfulResponse: null,
        matchedLandmarkId: matchedOffline.id,
        directions: offlineDirs,
        isOfflineResult: true,
      };
      setResult(nextRes);
      if (autoReadAloud) speakResponse(nextRes);
      return;
    }

    setIsLoadingAlternative(true);
    try {
      const res = await fetch('/api/directions', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fromLocation: currentLocation,
          toLandmark: altName,
          studentMode,
          newcomerMode,
        }),
      });
      const dirs = await res.json();
      if (!res.ok) {
        throw new Error(dirs.error || 'Failed to fetch directions for alternative.');
      }

      const nextRes: RecognitionResponse = {
        status: 'recognized',
        landmarkName: altName,
        landmarkCategory: matchedOffline?.category ?? 'Barcelona Landmark',
        confidenceNote: `Confirmed destination: ${altName}.`,
        alternativeLandmark: null,
        playfulResponse: null,
        matchedLandmarkId: matchedOffline?.id ?? altId,
        directions: dirs,
      };
      setResult(nextRes);
      if (autoReadAloud) speakResponse(nextRes);
    } catch (err) {
      if (matchedOffline) {
        const offlineDirs = computeOfflineDirections(
          currentLocation,
          matchedOffline,
          studentMode || newcomerMode
        );
        setResult({
          status: 'recognized',
          landmarkName: matchedOffline.name,
          landmarkCategory: matchedOffline.category,
          confidenceNote: `Offline fallback route to ${matchedOffline.name}.`,
          alternativeLandmark: null,
          playfulResponse: null,
          matchedLandmarkId: matchedOffline.id,
          directions: offlineDirs,
          isOfflineResult: true,
        });
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Could not update destination.');
      }
    } finally {
      setIsLoadingAlternative(false);
    }
  };

  const handleRouteToKnownLandmark = async (landmark: Landmark) => {
    setErrorMsg(null);
    setShowOfflineQuickPick(false);
    stopSpeaking();

    if (!isOnline) {
      const offlineDirs = computeOfflineDirections(
        currentLocation,
        landmark,
        studentMode || newcomerMode
      );
      const offlineRes: RecognitionResponse = {
        status: 'recognized',
        landmarkName: landmark.name,
        landmarkCategory: landmark.category,
        confidenceNote: `Offline route from ${currentLocation} via ${landmark.nearestStation}.`,
        alternativeLandmark: null,
        playfulResponse: null,
        matchedLandmarkId: landmark.id,
        directions: offlineDirs,
        isOfflineResult: true,
      };
      setResult(offlineRes);
      setActiveTab('sketch');
      if (autoReadAloud) speakResponse(offlineRes);
      return;
    }

    // Online: get rich AI directions, with instant fallback to offline solver if network hiccups
    setIsRecognizing(true);
    setActiveTab('sketch');
    try {
      const res = await fetch('/api/directions', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fromLocation: currentLocation,
          toLandmark: landmark.name,
          studentMode,
          newcomerMode,
        }),
      });
      const dirs = await res.json();
      if (!res.ok) throw new Error(dirs.error || 'Could not calculate route.');

      const nextRes: RecognitionResponse = {
        status: 'recognized',
        landmarkName: landmark.name,
        landmarkCategory: landmark.category,
        confidenceNote: `Selected from Barcelona guide (${landmark.district}).`,
        alternativeLandmark: null,
        playfulResponse: null,
        matchedLandmarkId: landmark.id,
        directions: dirs,
      };
      setResult(nextRes);
      if (autoReadAloud) speakResponse(nextRes);
    } catch {
      const offlineDirs = computeOfflineDirections(
        currentLocation,
        landmark,
        studentMode || newcomerMode
      );
      const offlineRes: RecognitionResponse = {
        status: 'recognized',
        landmarkName: landmark.name,
        landmarkCategory: landmark.category,
        confidenceNote: `Cached Barcelona transit route to ${landmark.name}.`,
        alternativeLandmark: null,
        playfulResponse: null,
        matchedLandmarkId: landmark.id,
        directions: offlineDirs,
        isOfflineResult: true,
      };
      setResult(offlineRes);
    } finally {
      setIsRecognizing(false);
    }
  };

  const handleConfirmDestination = (landmarkName: string, landmarkId: string | null) => {
    if (!result?.directions) return;
    stopSpeaking();

    const newLeg: TripLeg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fromName: currentLocation,
      toName: landmarkName,
      landmarkId,
      directions: result.directions,
      sketchDataUrl: lastSketchDataUrl,
      confirmedAt: new Date().toISOString(),
    };

    setLegs((prev) => [...prev, newLeg]);
    setCurrentLocation(landmarkName);
    setCustomStartInput(landmarkName);
    setResult(null);
    setLastSketchDataUrl(undefined);
    setChallengeBannerResult(null);
    canvasRef.current?.clear();
    if (challengeMode) {
      handlePickNewChallengeTarget();
    }
  };

  const handleRemoveLastLeg = () => {
    if (legs.length === 0) return;
    const removed = legs[legs.length - 1];
    setLegs((prev) => prev.slice(0, -1));
    setCurrentLocation(removed.fromName);
    setCustomStartInput(removed.fromName);
  };

  const handleResetTrip = () => {
    stopSpeaking();
    setLegs([]);
    setCurrentLocation(startingPoint);
    setCustomStartInput(startingPoint);
    setResult(null);
    setChallengeBannerResult(null);
    canvasRef.current?.clear();
  };

  const handleResetSketchOnly = () => {
    stopSpeaking();
    setResult(null);
    setErrorMsg(null);
    setShowOfflineQuickPick(false);
    setChallengeBannerResult(null);
    canvasRef.current?.clear();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Compact Sticky Top Bar (3-zone contract on desktop, <= 56px on mobile) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('sketch');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sketch &amp; Go Barcelona
          </a>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveTab('sketch')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'sketch'
                  ? 'font-semibold text-[#0F4C81] underline underline-offset-8 decoration-2'
                  : 'hover:text-slate-900'
              }`}
            >
              Sketch Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'map'
                  ? 'font-semibold text-[#0F4C81] underline underline-offset-8 decoration-2'
                  : 'hover:text-slate-900'
              }`}
            >
              Offline Map
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trip')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'trip'
                  ? 'font-semibold text-[#0F4C81] underline underline-offset-8 decoration-2'
                  : 'hover:text-slate-900'
              }`}
            >
              Trip Chain ({legs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('modes')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'modes'
                  ? 'font-semibold text-[#0F4C81] underline underline-offset-8 decoration-2'
                  : 'hover:text-slate-900'
              }`}
            >
              Modes
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            {legs.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSummaryModal(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F4C81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0c3d68] whitespace-nowrap shrink-0"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Finish Trip</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Non-intrusive Offline Mode Notice */}
      {!isOnline && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" />
            Offline mode active — use the Offline Barcelona Map or quick landmark picker for cached transit routes.
          </span>
        </div>
      )}

      {/* Main Content */}
      <main id="top" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-24 sm:px-6 lg:py-6">
        {/* SKETCH TAB (default view; 2-column on desktop) */}
        {activeTab === 'sketch' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left column: Starting Point + Sketch Canvas + Result */}
            <div className="space-y-4 lg:col-span-7">
              {/* Starting Point & Active Modes Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="h-4 w-4 shrink-0 text-[#0F4C81]" />
                    <span className="text-xs font-medium text-slate-500">
                      {legs.length === 0 ? 'Starting at' : 'Next leg from'}
                    </span>
                    <span className="truncate font-display text-sm font-bold text-slate-900">
                      {currentLocation}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingStart((prev) => !prev)}
                    className="min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#0F4C81] hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    {isEditingStart ? 'Done' : 'Change'}
                  </button>
                </div>

                {/* Quick mode indicators (interactive toggles, not static pill badges) */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStudentMode((v) => !v)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      studentMode
                        ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Student Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewcomerMode((v) => !v)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      newcomerMode
                        ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Newcomer Tips</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChallengeMode((v) => !v)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      challengeMode
                        ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Challenge</span>
                  </button>
                </div>

                {isEditingStart && (
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSelectStartingPoint(customStartInput);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={customStartInput}
                        onChange={(e) => setCustomStartInput(e.target.value)}
                        placeholder="Type any Barcelona metro, street, or landmark..."
                        className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-xl bg-[#0F4C81] px-4 text-xs font-semibold text-white hover:bg-[#0c3d68] whitespace-nowrap shrink-0"
                      >
                        Set
                      </button>
                    </form>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {QUICK_STARTS.map((hub) => (
                        <button
                          key={hub}
                          type="button"
                          onClick={() => handleSelectStartingPoint(hub)}
                          className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            currentLocation === hub
                              ? 'border-[#0F4C81] bg-slate-100 font-semibold text-[#0F4C81]'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {hub}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sketch Canvas */}
              <SketchCanvas
                ref={canvasRef}
                isSubmitting={isRecognizing}
                isOnline={isOnline}
                onSubmitSketch={handleIdentifySketch}
                submitLabel={challengeMode ? 'Reveal & Check Guess' : undefined}
                promptBanner={
                  challengeMode
                    ? hideChallengeTarget
                      ? 'Challenge active: Secret landmark hidden — pass to your friend to guess!'
                      : `Challenge card: Draw "${challengeTarget.name}" (${challengeTarget.sketchHint})`
                    : null
                }
              />

              {/* Inline Friend Guess input when Challenge Mode is active */}
              {challengeMode && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Pass-and-play friend’s guess
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHideChallengeTarget((v) => !v)}
                        className="text-xs font-semibold text-[#0F4C81] hover:underline"
                      >
                        {hideChallengeTarget ? 'Show card' : 'Hide card'}
                      </button>
                      <button
                        type="button"
                        onClick={handlePickNewChallengeTarget}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        New card
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={challengeGuess}
                    onChange={(e) => setChallengeGuess(e.target.value)}
                    placeholder="Friend types their guess here before revealing..."
                    className="mt-2 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none"
                  />
                  {challengeBannerResult && (
                    <p className="mt-2 text-xs font-semibold text-[#0F4C81]">
                      {challengeBannerResult}
                    </p>
                  )}
                </div>
              )}

              {/* Error feedback */}
              {errorMsg && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  {errorMsg}
                </div>
              )}

              {/* Offline fallback landmark picker */}
              {showOfflineQuickPick && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Offline Quick Destination
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Select the landmark you sketched to get instant offline TMB metro &amp; walking directions:
                  </p>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BARCELONA_LANDMARKS.slice(0, 9).map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => handleRouteToKnownLandmark(lm)}
                        className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-100 truncate"
                      >
                        {lm.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recognition & Directions Result */}
              {result && (
                <DirectionResultCard
                  result={result}
                  currentLocation={currentLocation}
                  isSpeaking={isSpeaking}
                  isLoadingAlternative={isLoadingAlternative}
                  onSpeak={() => speakResponse(result)}
                  onStopSpeak={stopSpeaking}
                  onConfirmDestination={handleConfirmDestination}
                  onChooseAlternative={handleChooseAlternative}
                  onResetSketch={handleResetSketchOnly}
                />
              )}
            </div>

            {/* Right column on Desktop: Running Trip Chain + Quick Offline Map preview */}
            <div className="space-y-6 lg:col-span-5">
              <TripChainPanel
                startingPoint={startingPoint}
                currentLocation={currentLocation}
                legs={legs}
                showSummaryModal={showSummaryModal}
                onOpenSummary={() => setShowSummaryModal(true)}
                onCloseSummary={() => setShowSummaryModal(false)}
                onRemoveLastLeg={handleRemoveLastLeg}
                onResetTrip={handleResetTrip}
              />

              <div className="hidden lg:block">
                <OfflineBarcelonaMap
                  currentLocation={currentLocation}
                  tripLegs={legs}
                  isOnline={isOnline}
                  studentMode={studentMode}
                  onRouteToLandmark={handleRouteToKnownLandmark}
                  onSetStartingPoint={handleSelectStartingPoint}
                />
              </div>
            </div>
          </div>
        )}

        {/* OFFLINE MAP TAB */}
        {activeTab === 'map' && (
          <div className="mx-auto max-w-5xl">
            <OfflineBarcelonaMap
              currentLocation={currentLocation}
              tripLegs={legs}
              isOnline={isOnline}
              studentMode={studentMode}
              onRouteToLandmark={handleRouteToKnownLandmark}
              onSetStartingPoint={handleSelectStartingPoint}
            />
          </div>
        )}

        {/* TRIP CHAIN TAB */}
        {activeTab === 'trip' && (
          <div className="mx-auto max-w-2xl">
            <TripChainPanel
              startingPoint={startingPoint}
              currentLocation={currentLocation}
              legs={legs}
              showSummaryModal={showSummaryModal}
              onOpenSummary={() => setShowSummaryModal(true)}
              onCloseSummary={() => setShowSummaryModal(false)}
              onRemoveLastLeg={handleRemoveLastLeg}
              onResetTrip={handleResetTrip}
            />
          </div>
        )}

        {/* MODES TAB */}
        {activeTab === 'modes' && (
          <div className="mx-auto max-w-2xl">
            <ModesPanel
              studentMode={studentMode}
              onToggleStudentMode={() => setStudentMode((v) => !v)}
              newcomerMode={newcomerMode}
              onToggleNewcomerMode={() => setNewcomerMode((v) => !v)}
              autoReadAloud={autoReadAloud}
              onToggleAutoReadAloud={() => setAutoReadAloud((v) => !v)}
              challengeMode={challengeMode}
              onToggleChallengeMode={() => setChallengeMode((v) => !v)}
              challengeTarget={challengeTarget}
              hideChallengeTarget={hideChallengeTarget}
              onToggleHideChallengeTarget={() => setHideChallengeTarget((v) => !v)}
              onPickNewChallengeTarget={handlePickNewChallengeTarget}
              challengeGuess={challengeGuess}
              onChangeChallengeGuess={setChallengeGuess}
              challengeScore={challengeScore}
              onJumpToLandmarkRoute={handleRouteToKnownLandmark}
            />
          </div>
        )}

        {/* Ensure summary modal also mounts when user clicks Finish Trip from non-sketch tabs */}
        {activeTab !== 'sketch' && activeTab !== 'trip' && showSummaryModal && (
          <TripChainPanel
            startingPoint={startingPoint}
            currentLocation={currentLocation}
            legs={legs}
            showSummaryModal={showSummaryModal}
            onOpenSummary={() => setShowSummaryModal(true)}
            onCloseSummary={() => setShowSummaryModal(false)}
            onRemoveLastLeg={handleRemoveLastLeg}
            onResetTrip={handleResetTrip}
          />
        )}
      </main>

      {/* Quiet Footer on Desktop */}
      <footer className="hidden lg:block border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Sketch &amp; Go Barcelona · Routes are AI suggestions — check live departures on the TMB App or Google Maps before travelling.
      </footer>

      {/* Mobile Bottom Tab Bar (Natural Thumb Zone, fixed 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden pb-safe"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('sketch')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'sketch' ? 'text-[#0F4C81]' : 'text-slate-500'
            }`}
          >
            <PenTool className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Sketch</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'map' ? 'text-[#0F4C81]' : 'text-slate-500'
            }`}
          >
            <MapIcon className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Map</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trip')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'trip' ? 'text-[#0F4C81]' : 'text-slate-500'
            }`}
          >
            <Route className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight tabular-nums">
              Trip{legs.length > 0 ? ` (${legs.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('modes')}
            className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'modes' ? 'text-[#0F4C81]' : 'text-slate-500'
            }`}
          >
            <SlidersHorizontal className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Modes</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
