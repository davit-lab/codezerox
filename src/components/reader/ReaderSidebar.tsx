import { useEffect, useRef, useState, type RefObject } from "react";
import type { PdfOutlineItem, PdfRotation } from "./pdfViewerEngine";
import type { PdfRendererHandle } from "./PdfRenderer";
import BookmarkPanel from "./BookmarkPanel";

export type ReaderSidebarTab = "outline" | "thumbnails" | "bookmarks";

interface ReaderSidebarProps {
  bookId: string;
  open: boolean;
  tab: ReaderSidebarTab;
  onTabChange: (tab: ReaderSidebarTab) => void;
  onClose: () => void;
  currentPage: number;
  totalPages: number;
  rotation: PdfRotation;
  rendererRef: RefObject<PdfRendererHandle>;
  onGoToPage: (page: number) => void;
}

const ReaderSidebar = ({
  bookId,
  open,
  tab,
  onTabChange,
  onClose,
  currentPage,
  totalPages,
  rotation,
  rendererRef,
  onGoToPage,
}: ReaderSidebarProps) => {
  const [outline, setOutline] = useState<PdfOutlineItem[]>([]);
  const [outlineLoading, setOutlineLoading] = useState(false);

  useEffect(() => {
    if (!open || tab !== "outline" || outline.length || !totalPages) return;
    let active = true;
    setOutlineLoading(true);
    rendererRef.current?.getOutline()
      .then((items) => {
        if (active) setOutline(items);
      })
      .catch(() => {
        if (active) setOutline([]);
      })
      .finally(() => {
        if (active) setOutlineLoading(false);
      });
    return () => { active = false; };
  }, [open, tab, totalPages, outline.length, rendererRef]);

  if (!open) return null;

  return (
    <aside className="reader-sidebar" aria-label="წიგნის ნავიგაცია">
      <div className="reader-sidebar-header">
        <div>
          <span className="reader-eyebrow">წიგნის სტრუქტურა</span>
          <h2>ნავიგაცია</h2>
        </div>
        <button onClick={onClose} className="reader-icon-btn" aria-label="პანელის დახურვა">
          <span className="material-symbols-rounded">close</span>
        </button>
      </div>
      <div className="reader-sidebar-tabs" role="tablist">
        <button className={tab === "outline" ? "active" : ""} onClick={() => onTabChange("outline")} role="tab" aria-selected={tab === "outline"}>
          <span className="material-symbols-rounded">toc</span>
          სარჩევი
        </button>
        <button className={tab === "thumbnails" ? "active" : ""} onClick={() => onTabChange("thumbnails")} role="tab" aria-selected={tab === "thumbnails"}>
          <span className="material-symbols-rounded">grid_view</span>
          გვერდები
        </button>
        <button className={tab === "bookmarks" ? "active" : ""} onClick={() => onTabChange("bookmarks")} role="tab" aria-selected={tab === "bookmarks"}>
          <span className="material-symbols-rounded">bookmark</span>
          სანიშნეები
        </button>
      </div>

      <div className="reader-sidebar-content">
        {tab === "outline" && (
          <div className="reader-outline-list">
            {outlineLoading ? (
              <div className="reader-panel-empty"><span className="material-symbols-rounded pdf-loading-icon">progress_activity</span>სარჩევი იტვირთება</div>
            ) : outline.length ? (
              outline.map((item, index) => (
                <button
                  key={`${item.title}-${index}`}
                  className={`reader-outline-item ${item.page === currentPage ? "active" : ""}`}
                  style={{ paddingLeft: `${14 + item.depth * 16}px` }}
                  onClick={() => onGoToPage(item.page)}
                >
                  <span>{item.title}</span>
                  <small>{item.page}</small>
                </button>
              ))
            ) : (
              <div className="reader-panel-empty">
                <span className="material-symbols-rounded">menu_book</span>
                <p>ამ PDF-ს ჩაშენებული სარჩევი არ აქვს.</p>
                <small>გამოიყენეთ გვერდების მინიატურები.</small>
              </div>
            )}
          </div>
        )}

        {tab === "thumbnails" && (
          <div className="reader-thumbnail-list">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <PdfThumbnail
                key={`${page}-${rotation}`}
                page={page}
                active={page === currentPage}
                rendererRef={rendererRef}
                onGoToPage={onGoToPage}
              />
            ))}
          </div>
        )}

        {tab === "bookmarks" && (
          <BookmarkPanel
            embedded
            bookId={bookId}
            currentPage={currentPage}
            onGoToPage={onGoToPage}
            isOpen
            onClose={onClose}
          />
        )}
      </div>
    </aside>
  );
};

interface PdfThumbnailProps {
  page: number;
  active: boolean;
  rendererRef: RefObject<PdfRendererHandle>;
  onGoToPage: (page: number) => void;
}

const PdfThumbnail = ({ page, active, rendererRef, onGoToPage }: PdfThumbnailProps) => {
  const rootRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "240px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !canvasRef.current || !rendererRef.current) return;
    return rendererRef.current.renderThumbnail(page, canvasRef.current, 150);
  }, [visible, page, rendererRef]);

  return (
    <button ref={rootRef} className={`reader-thumbnail ${active ? "active" : ""}`} onClick={() => onGoToPage(page)} aria-label={`გვერდი ${page}`}>
      <div className="reader-thumbnail-paper">
        <canvas ref={canvasRef} />
        {!visible && <span className="material-symbols-rounded">description</span>}
      </div>
      <span>{page}</span>
    </button>
  );
};

export default ReaderSidebar;
