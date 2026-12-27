import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import {
  PdfViewerEngine,
  type PdfFitMode,
  type PdfLayoutMode,
  type PdfOutlineItem,
  type PdfRotation,
  type PdfSearchResult,
} from "./pdfViewerEngine";

export interface PdfRendererHandle {
  goToPage: (page: number) => void;
  getOutline: () => Promise<PdfOutlineItem[]>;
  search: (query: string) => Promise<PdfSearchResult[]>;
  getPageText: (page: number) => Promise<string>;
  renderThumbnail: (page: number, canvas: HTMLCanvasElement, width?: number) => () => void;
}

interface PdfRendererProps {
  url: string;
  initialPage?: number;
  onPageChange?: (page: number, totalPages: number) => void;
  zoom: number;
  onZoomChange?: (zoom: number) => void;
  maxPages?: number;
  layoutMode: PdfLayoutMode;
  fitMode: PdfFitMode;
  rotation: PdfRotation;
  controlsVisible: boolean;
}

type Focal = { x: number; y: number };

const PdfRenderer = forwardRef<PdfRendererHandle, PdfRendererProps>(function PdfRenderer(
  {
    url,
    initialPage = 1,
    onPageChange,
    zoom,
    onZoomChange,
    maxPages,
    layoutMode,
    fitMode,
    rotation,
    controlsVisible,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PdfViewerEngine | null>(null);
  const pendingFocalRef = useRef<Focal | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef({ onPageChange, onZoomChange, zoom, initialPage });
  latest.current = { onPageChange, onZoomChange, zoom, initialPage };

  useImperativeHandle(ref, () => ({
    goToPage: (page) => engineRef.current?.goToPage(page),
    getOutline: () => engineRef.current?.getOutline() ?? Promise.resolve([]),
    search: (query) => engineRef.current?.search(query) ?? Promise.resolve([]),
    getPageText: (page) => engineRef.current?.getPageText(page) ?? Promise.resolve(""),
    renderThumbnail: (page, canvas, width) => engineRef.current?.renderThumbnail(page, canvas, width) ?? (() => {}),
  }), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !url) return;

    setLoading(true);
    setError(null);
    setProgress(0);

    const engine = new PdfViewerEngine(container, {
      onPageChange: (page, total) => latest.current.onPageChange?.(page, total),
      onProgress: setProgress,
      onZoomRequest: (z, focal) => {
        const handler = latest.current.onZoomChange;
        if (handler) {
          pendingFocalRef.current = focal;
          handler(z);
        } else {
          engine.setZoom(z, focal);
        }
      },
    });
    engineRef.current = engine;

    engine
      .load(url, { maxPages, initialPage: latest.current.initialPage, zoom: latest.current.zoom })
      .then(() => setLoading(false))
      .catch((err) => {
        if (engineRef.current !== engine) return;
        console.error("PDF load error:", err);
        setError("PDF-ის ჩატვირთვა ვერ მოხერხდა. სცადეთ გვერდის განახლება.");
        setLoading(false);
      });

    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [url, maxPages]);

  useLayoutEffect(() => {
    const focal = pendingFocalRef.current ?? undefined;
    pendingFocalRef.current = null;
    engineRef.current?.setZoom(zoom, focal);
  }, [zoom]);

  useLayoutEffect(() => {
    engineRef.current?.setLayoutMode(layoutMode);
  }, [layoutMode]);

  useLayoutEffect(() => {
    engineRef.current?.setFitMode(fitMode);
  }, [fitMode]);

  useLayoutEffect(() => {
    engineRef.current?.setRotation(rotation);
  }, [rotation]);

  useLayoutEffect(() => {
    engineRef.current?.setChromeVisible(controlsVisible);
  }, [controlsVisible]);

  return (
    <div className="pdf-renderer-shell">
      {loading && (
        <div className="pdf-loading-state" aria-live="polite">
          <div className="pdf-loading-spinner">
            <span className="material-symbols-rounded pdf-loading-icon">progress_activity</span>
            <p>იტვირთება{progress > 0 ? ` ${Math.round(progress * 100)}%` : "..."}</p>
            {progress > 0 && (
              <div className="pdf-loading-bar">
                <div style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            )}
          </div>
        </div>
      )}
      {error && (
        <div className="pdf-error-state">
          <span className="material-symbols-rounded">error</span>
          <p>{error}</p>
          <button className="reader-action-btn" onClick={() => window.location.reload()}>ხელახლა ცდა</button>
        </div>
      )}
      <div ref={containerRef} className="pdf-scroll-container" aria-label="PDF გვერდები" />
    </div>
  );
});

export default PdfRenderer;
