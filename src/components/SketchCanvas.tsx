import React, {useCallback, useEffect, useImperativeHandle, useRef, useState} from 'react';
import {Camera, Eraser, ImageUp, PenTool, RotateCcw, Sparkles, Trash2} from 'lucide-react';

export interface SketchCanvasHandle {
  exportImage: () => {base64: string; mimeType: string} | null;
  clear: () => void;
  hasContent: () => boolean;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  points: StrokePoint[];
  color: string;
  width: number;
}

interface SketchCanvasProps {
  onContentChange?: (hasContent: boolean) => void;
  onSubmitSketch?: () => void;
  isSubmitting?: boolean;
  isOnline?: boolean;
  submitLabel?: string;
  promptBanner?: string | null;
}

const PEN_COLORS = [
  {name: 'Ink', value: '#0F172A'},
  {name: 'Cobalt', value: '#0F4C81'},
  {name: 'TMB Red', value: '#E2001A'},
  {name: 'Park Green', value: '#35A847'},
  {name: 'Gold', value: '#D97706'},
];

const PEN_WIDTHS = [
  {label: 'Fine', value: 3},
  {label: 'Medium', value: 6},
  {label: 'Bold', value: 11},
];

export const SketchCanvas = React.forwardRef<SketchCanvasHandle, SketchCanvasProps>(
  ({onContentChange, onSubmitSketch, isSubmitting = false, isOnline = true, submitLabel, promptBanner}, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [strokes, setStrokes] = useState<Stroke[]>([]);
    const currentStrokeRef = useRef<Stroke | null>(null);
    const isDrawingRef = useRef(false);

    const [penColor, setPenColor] = useState(PEN_COLORS[0].value);
    const [penWidth, setPenWidth] = useState(PEN_WIDTHS[1].value);
    const [isEraser, setIsEraser] = useState(false);

    const [uploadedPhoto, setUploadedPhoto] = useState<{dataUrl: string; mimeType: string; name: string} | null>(null);

    const hasContent = strokes.length > 0 || uploadedPhoto !== null;

    useEffect(() => {
      onContentChange?.(hasContent);
    }, [hasContent, onContentChange]);

    const redrawCanvas = useCallback(
      (strokeList: Stroke[]) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const width = canvas.width / dpr;
        const height = canvas.height / dpr;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.scale(dpr, dpr);

        for (const stroke of strokeList) {
          if (stroke.points.length === 0) continue;
          ctx.strokeStyle = stroke.color;
          ctx.lineWidth = stroke.width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          ctx.beginPath();
          if (stroke.points.length === 1) {
            const p = stroke.points[0];
            ctx.fillStyle = stroke.color;
            ctx.arc(p.x, p.y, stroke.width / 2, 0, Math.PI * 2);
            ctx.fill();
            continue;
          }

          ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length - 1; i++) {
            const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
            const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
            ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
          }
          const last = stroke.points[stroke.points.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        }

        // Subtle watermark frame edge when empty is handled in JSX overlay, keep canvas clean
        void width;
        void height;
        ctx.restore();
      },
      []
    );

    // Resize canvas crisply to container
    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const syncSize = () => {
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        redrawCanvas(strokes);
      };

      syncSize();
      const observer = new ResizeObserver(syncSize);
      observer.observe(container);
      return () => observer.disconnect();
    }, [redrawCanvas, strokes]);

    useEffect(() => {
      redrawCanvas(strokes);
    }, [strokes, redrawCanvas]);

    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (uploadedPhoto) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      const pt = getCanvasPoint(e);
      const activeColor = isEraser ? '#FFFFFF' : penColor;
      const activeWidth = isEraser ? penWidth * 2.5 : penWidth;
      currentStrokeRef.current = {
        points: [pt],
        color: activeColor,
        width: activeWidth,
      };
      redrawCanvas([...strokes, currentStrokeRef.current]);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current || !currentStrokeRef.current) return;
      const pt = getCanvasPoint(e);
      currentStrokeRef.current.points.push(pt);
      redrawCanvas([...strokes, currentStrokeRef.current]);
    };

    const finishStroke = () => {
      if (!isDrawingRef.current || !currentStrokeRef.current) return;
      isDrawingRef.current = false;
      const completed = currentStrokeRef.current;
      currentStrokeRef.current = null;
      setStrokes((prev) => [...prev, completed]);
    };

    const handleUndo = () => {
      if (uploadedPhoto) {
        setUploadedPhoto(null);
        return;
      }
      setStrokes((prev) => prev.slice(0, -1));
    };

    const handleClear = useCallback(() => {
      setStrokes([]);
      setUploadedPhoto(null);
      currentStrokeRef.current = null;
    }, []);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        // Downscale large mobile camera photos to keep payload fast and crisp
        const img = new Image();
        img.onload = () => {
          const maxDim = 1280;
          let targetW = img.width;
          let targetH = img.height;
          if (targetW > maxDim || targetH > maxDim) {
            const ratio = Math.min(maxDim / targetW, maxDim / targetH);
            targetW = Math.round(targetW * ratio);
            targetH = Math.round(targetH * ratio);
          }
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = targetW;
          tempCanvas.height = targetH;
          const ctx = tempCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const compressedUrl = tempCanvas.toDataURL('image/jpeg', 0.85);
            setUploadedPhoto({
              dataUrl: compressedUrl,
              mimeType: 'image/jpeg',
              name: file.name,
            });
          } else {
            setUploadedPhoto({
              dataUrl: reader.result as string,
              mimeType: file.type || 'image/jpeg',
              name: file.name,
            });
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    };

    useImperativeHandle(
      ref,
      () => ({
        exportImage: () => {
          if (uploadedPhoto) {
            return {
              base64: uploadedPhoto.dataUrl,
              mimeType: uploadedPhoto.mimeType,
            };
          }
          if (strokes.length === 0) return null;
          const canvas = canvasRef.current;
          if (!canvas) return null;

          // Composite onto solid white background so AI vision reads dark strokes clearly
          const outCanvas = document.createElement('canvas');
          outCanvas.width = canvas.width;
          outCanvas.height = canvas.height;
          const outCtx = outCanvas.getContext('2d');
          if (!outCtx) return null;
          outCtx.fillStyle = '#FFFFFF';
          outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
          outCtx.drawImage(canvas, 0, 0);

          return {
            base64: outCanvas.toDataURL('image/png'),
            mimeType: 'image/png',
          };
        },
        clear: handleClear,
        hasContent: () => strokes.length > 0 || uploadedPhoto !== null,
      }),
      [handleClear, strokes.length, uploadedPhoto]
    );

    return (
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
        {promptBanner && (
          <div className="border-b border-slate-100 bg-slate-50/90 px-4 py-2.5 text-sm font-medium text-slate-700 rounded-t-2xl">
            {promptBanner}
          </div>
        )}

        {/* Drawing surface */}
        <div
          ref={containerRef}
          className="notebook-grid relative h-[320px] sm:h-[380px] lg:h-[420px] w-full overflow-hidden rounded-t-2xl"
        >
          {uploadedPhoto ? (
            <div className="relative flex h-full w-full items-center justify-center bg-slate-100 p-3">
              <img
                src={uploadedPhoto.dataUrl}
                alt="Uploaded notebook sketch or landmark photo"
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full rounded-xl object-contain shadow-xs"
              />
              <button
                type="button"
                onClick={() => setUploadedPhoto(null)}
                className="absolute right-3 top-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm border border-slate-200 hover:bg-white"
              >
                <Trash2 className="h-4 w-4 text-red-600" />
                <span>Remove Photo</span>
              </button>
            </div>
          ) : (
            <>
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                style={{touchAction: 'none'}}
                className="block h-full w-full cursor-crosshair"
              />
              {strokes.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <PenTool className="h-8 w-8 text-slate-300" />
                  <p className="mt-2.5 font-display text-base font-semibold text-slate-500">
                    Sketch a Barcelona landmark here
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                    Try Sagrada Família spires, Park Güell lizard, Arc de Triomf, Camp Nou, or upload a photo from your notebook.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Controls dock placed in natural thumb reach */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 p-3 sm:p-4 rounded-b-2xl">
          {/* Pen colors & widths row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" role="group" aria-label="Ink color">
              {PEN_COLORS.map((c) => {
                const active = !isEraser && penColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => {
                      setIsEraser(false);
                      setPenColor(c.value);
                    }}
                    aria-label={c.name}
                    title={c.name}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform active:scale-95 ${
                      active ? 'bg-white ring-2 ring-[#0F4C81] shadow-xs' : 'hover:bg-white/80'
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-black/15"
                      style={{backgroundColor: c.value}}
                    />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setIsEraser((prev) => !prev)}
                aria-label="Eraser"
                title="Eraser"
                className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                  isEraser
                    ? 'bg-[#0F4C81] text-white'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Eraser className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
              {PEN_WIDTHS.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => setPenWidth(w.value)}
                  className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    penWidth === w.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!hasContent}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!hasContent}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {uploadedPhoto ? <Camera className="h-4 w-4 text-[#0F4C81]" /> : <ImageUp className="h-4 w-4 text-[#0F4C81]" />}
              <span>Photo / Notebook</span>
            </button>

            {onSubmitSketch && (
              <button
                type="button"
                onClick={onSubmitSketch}
                disabled={!hasContent || isSubmitting}
                className="ml-auto inline-flex min-h-[48px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0c3d68] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {isSubmitting
                    ? 'Reading sketch...'
                    : submitLabel || (isOnline ? 'Identify & Route' : 'Route Offline')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
);

SketchCanvas.displayName = 'SketchCanvas';
