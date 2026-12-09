import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useCallback, useState } from "react";
import Atmosphere from "@/components/layout/Atmosphere";
import { useBook } from "@/hooks/useBooks";
import { usePurchase, useBookPdfUrl, useBookPreviewPdfUrl } from "@/hooks/usePurchases";
import { useAuth } from "@/hooks/useAuth";
import { useReadingProgress, useUpdateReadingProgress } from "@/hooks/useReadingProgress";
import { useBookmarks } from "@/hooks/useBookmarks";
import { toast } from "sonner";
import PdfRenderer, { type PdfRendererHandle } from "@/components/reader/PdfRenderer";
import {
  clampZoom,
  MAX_ZOOM,
  MIN_ZOOM,
  type PdfFitMode,
  type PdfLayoutMode,
  type PdfRotation,
} from "@/components/reader/pdfViewerEngine";
import ReaderSidebar, { type ReaderSidebarTab } from "@/components/reader/ReaderSidebar";
import ReaderSearch from "@/components/reader/ReaderSearch";
import "@/styles/book-reader.css";

const PROTECTION_STYLES = `
  .reader-protected {
    -webkit-user-select: none !important;
    -moz-user-select: none !important;
    user-select: none !important;
    -webkit-touch-callout: none !important;
  }
  .reader-protected input, .reader-protected textarea { -webkit-user-select: text !important; user-select: text !important; }
  @media print {
    .reader-protected, .reader-protected * { display: none !important; visibility: hidden !important; }
    body::after {
      content: "ბეჭდვა აკრძალულია";
      display: block !important;
      font-size: 48px;
      text-align: center;
      padding-top: 200px;
      color: var(--ruby);
    }
  }
  .reader-watermark-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 10;
    background: rgba(95, 19, 202, 0.02);
  }
  .reader-screenshot-guard {
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: var(--bg-void);
    display: none;
    align-items: center;
    justify-content: center;
    color: var(--text-white);
    font-size: 24px;
    font-family: var(--font-georgian);
  }
  .reader-screenshot-guard.active { display: flex !important; }
`;

const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
type ReaderTheme = "dark" | "light" | "sepia" | "oled";

const BookReader = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get("preview") === "true";
  const PREVIEW_MAX_PAGES = 15;
  const navigate = useNavigate();
  const readerRootRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<PdfRendererHandle>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRestoredProgress = useRef(false);
  const initialPageRef = useRef<number | null>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { user, isLoading: authLoading } = useAuth();
  const { data: book, isLoading: bookLoading } = useBook(id!);
  const { data: purchase, isLoading: purchaseLoading } = usePurchase(id!);
  const { data: pdfUrl, isLoading: pdfLoading } = useBookPdfUrl(id!, book?.pdf_url || null, book?.is_free || false);
  const { data: previewPdfUrl, isLoading: previewPdfLoading } = useBookPreviewPdfUrl(id!, isPreview ? (book?.preview_pdf_url || book?.pdf_url || null) : null);
  const { data: progress } = useReadingProgress(id!);
  const updateProgress = useUpdateReadingProgress();
  const { data: bookmarks = [] } = useBookmarks(id!);

  const [screenshotBlocked, setScreenshotBlocked] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fitMode, setFitMode] = useState<PdfFitMode>("width");
  const [layoutMode, setLayoutMode] = useState<PdfLayoutMode>("continuous");
  const [rotation, setRotation] = useState<PdfRotation>(0);
  const [showControls, setShowControls] = useState(true);
  const [bgTheme, setBgTheme] = useState<ReaderTheme>("dark");
  const [showSidebar, setShowSidebar] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<ReaderSidebarTab>("thumbnails");
  const [showSearch, setShowSearch] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentPageHasBookmark = bookmarks.some((bookmark) => bookmark.page_number === currentPage);

  const saveProgress = useCallback((page: number) => {
    if (!id || !user || isPreview) return;
    updateProgress.mutate({ bookId: id, lastPage: page });
  }, [id, user, isPreview, updateProgress]);

  const handlePageChange = useCallback((page: number, total: number) => {
    setCurrentPage(page);
    setTotalPages(total);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => saveProgress(page), 2000);
  }, [saveProgress]);

  const handleGoToPage = useCallback((page: number) => {
    const maxPages = totalPages || book?.pages || 9999;
    const validPage = Math.min(maxPages, Math.max(1, Math.round(page)));
    setCurrentPage(validPage);
    rendererRef.current?.goToPage(validPage);
  }, [totalPages, book?.pages]);

  const handlePageStep = useCallback((direction: "prev" | "next") => {
    const maxPages = totalPages || book?.pages || 9999;
    let newPage: number;
    if (layoutMode === "double") {
      const spreadStart = Math.floor((currentPage - 1) / 2) * 2 + 1;
      newPage = direction === "next" ? spreadStart + 2 : spreadStart - 2;
    } else {
      newPage = direction === "next" ? currentPage + 1 : currentPage - 1;
    }
    handleGoToPage(Math.min(maxPages, Math.max(1, newPage)));
  }, [currentPage, layoutMode, totalPages, book?.pages, handleGoToPage]);

  const handleZoom = useCallback((direction: "in" | "out") => {
    setZoom((previous) => {
      if (direction === "in") return ZOOM_LEVELS.find((value) => value > previous + 0.01) ?? previous;
      return [...ZOOM_LEVELS].reverse().find((value) => value < previous - 0.01) ?? previous;
    });
  }, []);

  const handleZoomChange = useCallback((value: number) => setZoom(clampZoom(value)), []);

  const openSidebar = useCallback((tab: ReaderSidebarTab) => {
    setSidebarTab(tab);
    setShowSidebar(true);
  }, []);

  const handleSidebarGo = useCallback((page: number) => {
    handleGoToPage(page);
    if (window.innerWidth < 768) setShowSidebar(false);
  }, [handleGoToPage]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (readerRootRef.current?.requestFullscreen) await readerRootRef.current.requestFullscreen();
      else toast.info("ეს ბრაუზერი სრულ ეკრანს არ უჭერს მხარს");
    } catch {
      toast.error("სრული ეკრანის ჩართვა ვერ მოხერხდა");
    }
  }, []);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = PROTECTION_STYLES;
    document.head.appendChild(style);
    return () => { style.remove(); };
  }, []);

  useEffect(() => {
    const onFullscreen = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  useEffect(() => {
    if (!isPreview && !authLoading && !user) navigate("/auth", { replace: true });
  }, [isPreview, authLoading, user, navigate]);

  useEffect(() => {
    if (isFullscreen && !showSidebar && !showSearch && !showShortcuts) {
      const resetTimer = () => {
        setShowControls(true);
        if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
        hideControlsTimer.current = setTimeout(() => setShowControls(false), 3500);
      };
      document.addEventListener("mousemove", resetTimer);
      document.addEventListener("touchstart", resetTimer);
      resetTimer();
      return () => {
        document.removeEventListener("mousemove", resetTimer);
        document.removeEventListener("touchstart", resetTimer);
        if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
      };
    }
    setShowControls(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
  }, [isFullscreen, showSidebar, showSearch, showShortcuts]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === "f") {
        event.preventDefault();
        setShowSearch(true);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && (key === "p" || key === "s")) {
        event.preventDefault();
        event.stopPropagation();
        toast.error("ბეჭდვა/შენახვა აკრძალულია");
        return;
      }
      if (event.key === "PrintScreen") {
        event.preventDefault();
        setScreenshotBlocked(true);
        navigator.clipboard.writeText("").catch(() => {});
        toast.error("სქრინშოტი აკრძალულია");
        setTimeout(() => setScreenshotBlocked(false), 2000);
        return;
      }
      if (event.key === "Escape") {
        setShowSearch(false);
        setShowShortcuts(false);
        setShowSidebar(false);
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;

      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        handlePageStep("prev");
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === " ") {
        event.preventDefault();
        handlePageStep("next");
      } else if ((event.ctrlKey || event.metaKey) && (event.key === "=" || event.key === "+")) {
        event.preventDefault();
        handleZoom("in");
      } else if ((event.ctrlKey || event.metaKey) && event.key === "-") {
        event.preventDefault();
        handleZoom("out");
      } else if ((event.ctrlKey || event.metaKey) && event.key === "0") {
        event.preventDefault();
        setZoom(1);
      } else if (!event.ctrlKey && !event.metaKey && key === "f") {
        event.preventDefault();
        void toggleFullscreen();
      } else if (!event.ctrlKey && !event.metaKey && key === "t") {
        event.preventDefault();
        setSidebarTab("thumbnails");
        setShowSidebar((value) => !value);
      } else if (!event.ctrlKey && !event.metaKey && key === "r") {
        event.preventDefault();
        setRotation((value) => ((value + 90) % 360) as PdfRotation);
      } else if (event.key === "?") {
        event.preventDefault();
        setShowShortcuts(true);
      }
    };

    const handleContextMenu = (event: MouseEvent) => event.preventDefault();
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setScreenshotBlocked(true);
        setTimeout(() => setScreenshotBlocked(false), 1500);
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [handlePageStep, handleZoom, toggleFullscreen]);

  useEffect(() => {
    if (progress?.last_page && progress.last_page > 1 && initialPageRef.current === null) {
      initialPageRef.current = progress.last_page;
      setCurrentPage(progress.last_page);
    }
    if (progress && totalPages > 0 && !hasRestoredProgress.current) {
      hasRestoredProgress.current = true;
      if (progress.last_page > 1) {
        rendererRef.current?.goToPage(Math.min(progress.last_page, totalPages));
        toast.info(`კითხვის გაგრძელება გვერდი ${progress.last_page}-დან`, { duration: 3000 });
      }
    }
  }, [progress, totalPages]);

  useEffect(() => () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (id && user && pdfUrl) updateProgress.mutate({ bookId: id, lastPage: progress?.last_page ?? 1 });
  }, [id, user, pdfUrl]);

  if (bookLoading || (!isPreview && (authLoading || purchaseLoading))) {
    return (
      <>
        <Atmosphere />
        <div className="reader-loading-screen"><span className="material-symbols-rounded reader-loading-large pdf-loading-icon">progress_activity</span></div>
      </>
    );
  }

  if (!isPreview && !user) return null;

  if (!book) {
    return (
      <>
        <Atmosphere />
        <div className="reader-loading-screen">
          <span className="material-symbols-rounded reader-loading-large">error</span>
          <p className="reader-loading-copy">წიგნი ვერ მოიძებნა</p>
          <Link to="/my-books" className="btn btn-gold">ჩემი წიგნები</Link>
        </div>
      </>
    );
  }

  const hasAccess = isPreview || book.is_free || !!purchase;
  if (!hasAccess) {
    return (
      <>
        <Atmosphere />
        <div className="reader-loading-screen">
          <span className="material-symbols-rounded reader-loading-large reader-lock-icon">lock</span>
          <p className="reader-loading-copy">არ გაქვთ წვდომა</p>
          <Link to={`/books/${id}`} className="btn btn-gold">შეძენა</Link>
        </div>
      </>
    );
  }

  const activePdfUrl = isPreview ? previewPdfUrl : pdfUrl;
  const activePdfLoading = isPreview ? previewPdfLoading : pdfLoading;

  if (!book.pdf_url) {
    return (
      <>
        <Atmosphere />
        <div className="reader-loading-screen">
          <span className="material-symbols-rounded reader-loading-large">description_off</span>
          <p className="reader-loading-copy">PDF ფაილი არ არის ატვირთული</p>
          <Link to="/my-books" className="btn btn-ghost">უკან</Link>
        </div>
      </>
    );
  }

  const progressPercent = totalPages > 0 ? Math.min(Math.round((currentPage / totalPages) * 100), 100) : 0;

  return (
    <div ref={readerRootRef} className={`reader-protected reader-theme-${bgTheme} ${showControls ? "reader-controls-visible" : "reader-controls-hidden"}`}>
      <div className={`reader-screenshot-guard ${screenshotBlocked ? "active" : ""}`}><span>სქრინშოტი აკრძალულია</span></div>

      <header className={`reader-topbar ${showControls ? "visible" : "hidden"}`}>
        <div className="reader-topbar-left">
          <Link to="/my-books" className="reader-icon-btn" title="უკან"><span className="material-symbols-rounded">arrow_back</span></Link>
          <div className="reader-title-block">
            <h1 className="reader-title">{book.title}</h1>
            <p className="reader-author">{book.author}</p>
          </div>
        </div>
        <div className="reader-topbar-center">
          <button onClick={() => handlePageStep("prev")} className="reader-icon-btn" disabled={currentPage <= 1} aria-label="წინა გვერდი"><span className="material-symbols-rounded">chevron_left</span></button>
          <PageInput current={currentPage} total={totalPages || book.pages || 0} onGo={handleGoToPage} />
          <button onClick={() => handlePageStep("next")} className="reader-icon-btn" disabled={currentPage >= (totalPages || book.pages || 9999)} aria-label="შემდეგი გვერდი"><span className="material-symbols-rounded">chevron_right</span></button>
        </div>
        <div className="reader-topbar-right">
          <button onClick={() => setShowSearch(true)} className="reader-icon-btn" title="წიგნში ძებნა (Ctrl+F)" aria-label="წიგნში ძებნა"><span className="material-symbols-rounded">search</span></button>
          <button onClick={() => openSidebar("thumbnails")} className={`reader-icon-btn ${showSidebar ? "reader-tool-active" : ""}`} title="გვერდები და სარჩევი (T)" aria-label="გვერდები და სარჩევი"><span className="material-symbols-rounded">side_navigation</span></button>
          <button onClick={() => openSidebar("bookmarks")} className={`reader-icon-btn ${currentPageHasBookmark ? "reader-bookmark-active" : ""}`} title="სანიშნეები" aria-label="სანიშნეები">
            <span className="material-symbols-rounded">{currentPageHasBookmark ? "bookmark" : "bookmark_border"}</span>
          </button>
        </div>
      </header>

      <div className={`reader-toolbar ${showControls ? "visible" : "hidden"}`}>
        <div className="reader-toolbar-group reader-zoom-group">
          <button onClick={() => handleZoom("out")} className="reader-icon-btn reader-icon-btn-sm" disabled={zoom <= MIN_ZOOM} aria-label="შემცირება"><span className="material-symbols-rounded">remove</span></button>
          <button onClick={() => setZoom(1)} className="reader-zoom-label" title="ზუმის აღდგენა">{Math.round(zoom * 100)}%</button>
          <button onClick={() => handleZoom("in")} className="reader-icon-btn reader-icon-btn-sm" disabled={zoom >= MAX_ZOOM} aria-label="გაზრდა"><span className="material-symbols-rounded">add</span></button>
        </div>
        <div className="reader-toolbar-group reader-fit-group">
          <button className={`reader-tool-btn ${fitMode === "width" ? "active" : ""}`} onClick={() => { setFitMode("width"); setZoom(1); }} title="სიგანეზე მორგება"><span className="material-symbols-rounded">width</span><span>სიგანე</span></button>
          <button className={`reader-tool-btn ${fitMode === "page" ? "active" : ""}`} onClick={() => { setFitMode("page"); setZoom(1); }} title="მთლიანი გვერდი"><span className="material-symbols-rounded">fit_page</span><span>გვერდი</span></button>
          <button className={`reader-tool-btn ${fitMode === "actual" ? "active" : ""}`} onClick={() => { setFitMode("actual"); setZoom(1); }} title="რეალური ზომა">100%</button>
        </div>
        <div className="reader-toolbar-group reader-layout-group" aria-label="კითხვის რეჟიმი">
          <button className={layoutMode === "continuous" ? "active" : ""} onClick={() => setLayoutMode("continuous")} title="უწყვეტი სქროლი" aria-label="უწყვეტი სქროლი"><span className="material-symbols-rounded">view_stream</span></button>
          <button className={layoutMode === "single" ? "active" : ""} onClick={() => setLayoutMode("single")} title="ერთი გვერდი" aria-label="ერთი გვერდი"><span className="material-symbols-rounded">description</span></button>
          <button className={layoutMode === "double" ? "active" : ""} onClick={() => setLayoutMode("double")} title="ორი გვერდი" aria-label="ორი გვერდი"><span className="material-symbols-rounded">auto_stories</span></button>
        </div>
        <div className="reader-toolbar-spacer" />
        <button className="reader-icon-btn" onClick={() => setRotation((value) => ((value + 90) % 360) as PdfRotation)} title="90°-ით მობრუნება (R)" aria-label="გვერდის მობრუნება"><span className="material-symbols-rounded">rotate_right</span></button>
        <div className="reader-bg-switcher" aria-label="ფონის თემა">
          {(["dark", "light", "sepia", "oled"] as const).map((theme) => (
            <button key={theme} onClick={() => setBgTheme(theme)} className={`reader-bg-dot reader-bg-${theme} ${bgTheme === theme ? "active" : ""}`} title={{ dark: "მუქი", light: "ღია", sepia: "სეფია", oled: "OLED" }[theme]} aria-label={{ dark: "მუქი თემა", light: "ღია თემა", sepia: "სეფია", oled: "OLED თემა" }[theme]} />
          ))}
        </div>
        <button className="reader-icon-btn" onClick={() => void toggleFullscreen()} title="სრული ეკრანი (F)" aria-label="სრული ეკრანი"><span className="material-symbols-rounded">{isFullscreen ? "fullscreen_exit" : "fullscreen"}</span></button>
        <button className="reader-icon-btn" onClick={() => setShowShortcuts(true)} title="ღილაკების დახმარება" aria-label="ღილაკების დახმარება"><span className="material-symbols-rounded">keyboard</span></button>
      </div>

      <main className="reader-main">
        <div className="reader-watermark-overlay" />
        {activePdfLoading ? (
          <div className="reader-loading-screen"><span className="material-symbols-rounded reader-loading-large pdf-loading-icon">progress_activity</span></div>
        ) : activePdfUrl ? (
          <PdfRenderer
            ref={rendererRef}
            url={activePdfUrl}
            initialPage={isPreview ? 1 : (initialPageRef.current ?? 1)}
            onPageChange={handlePageChange}
            zoom={zoom}
            onZoomChange={handleZoomChange}
            maxPages={isPreview ? PREVIEW_MAX_PAGES : undefined}
            layoutMode={layoutMode}
            fitMode={fitMode}
            rotation={rotation}
            controlsVisible={showControls}
          />
        ) : (
          <div className="reader-loading-screen"><span className="material-symbols-rounded reader-loading-large">error</span><p className="reader-loading-copy">PDF ვერ ჩაიტვირთა</p></div>
        )}
      </main>

      <div className={`reader-bottom-bar ${showControls ? "visible" : "hidden"}`}>
        <span className="material-symbols-rounded">menu_book</span>
        <input
          className="reader-page-slider"
          type="range"
          min={1}
          max={Math.max(1, totalPages)}
          value={Math.min(currentPage, Math.max(1, totalPages))}
          onChange={(event) => handleGoToPage(Number(event.target.value))}
          aria-label="გვერდზე სწრაფი გადასვლა"
          style={{ "--reader-progress": `${progressPercent}%` } as React.CSSProperties}
        />
        <span className="reader-progress-label">{progressPercent}% · {currentPage}/{totalPages || "?"}</span>
      </div>

      <ReaderSidebar
        bookId={id!}
        open={showSidebar}
        tab={sidebarTab}
        onTabChange={setSidebarTab}
        onClose={() => setShowSidebar(false)}
        currentPage={currentPage}
        totalPages={totalPages}
        rotation={rotation}
        rendererRef={rendererRef}
        onGoToPage={handleSidebarGo}
      />

      <ReaderSearch
        open={showSearch}
        onClose={() => setShowSearch(false)}
        onSearch={(query) => rendererRef.current?.search(query) ?? Promise.resolve([])}
        onGoToPage={(page) => { handleGoToPage(page); if (window.innerWidth < 768) setShowSearch(false); }}
      />

      {showShortcuts && (
        <div className="reader-modal-backdrop" onClick={() => setShowShortcuts(false)}>
          <section className="reader-shortcuts-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="კლავიატურის ღილაკები">
            <div className="reader-shortcuts-header"><div><span className="reader-eyebrow">სწრაფი მართვა</span><h2>კლავიატურის ღილაკები</h2></div><button className="reader-icon-btn" onClick={() => setShowShortcuts(false)} aria-label="დახურვა"><span className="material-symbols-rounded">close</span></button></div>
            <div className="reader-shortcuts-grid">
              {[
                ["← / →", "წინა / შემდეგი გვერდი"],
                ["Ctrl + F", "წიგნში ძებნა"],
                ["Ctrl + / −", "ზუმის შეცვლა"],
                ["Ctrl + 0", "ზუმის აღდგენა"],
                ["T", "მინიატურების პანელი"],
                ["R", "გვერდის მობრუნება"],
                ["F", "სრული ეკრანი"],
                ["Esc", "პანელის დახურვა"],
              ].map(([keys, description]) => <div key={keys}><kbd>{keys}</kbd><span>{description}</span></div>)}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

const PageInput = ({ current, total, onGo }: { current: number; total: number; onGo: (page: number) => void }) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");

  if (editing) {
    return (
      <input
        type="number"
        className="reader-page-input-inline"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") { onGo(parseInt(value, 10)); setEditing(false); }
          if (event.key === "Escape") setEditing(false);
        }}
        onBlur={() => setEditing(false)}
        autoFocus
        min={1}
        max={total}
        aria-label="გვერდის ნომერი"
      />
    );
  }

  return (
    <button className="reader-page-display" onClick={() => { setValue(String(current)); setEditing(true); }} title="გვერდზე გადასვლა">
      <span>{current}</span><span className="reader-page-sep">/</span><span>{total || "?"}</span>
    </button>
  );
};

export default BookReader;
