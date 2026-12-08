import { useEffect, useRef, useState } from "react";
import type { PdfSearchResult } from "./pdfViewerEngine";

interface ReaderSearchProps {
  open: boolean;
  onClose: () => void;
  onSearch: (query: string) => Promise<PdfSearchResult[]>;
  onGoToPage: (page: number) => void;
}

const ReaderSearch = ({ open, onClose, onSearch, onGoToPage }: ReaderSearchProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PdfSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  if (!open) return null;

  const runSearch = async () => {
    const clean = query.trim();
    if (clean.length < 2) return;
    const request = ++requestRef.current;
    setSearching(true);
    setSearched(true);
    try {
      const found = await onSearch(clean);
      if (request === requestRef.current) setResults(found);
    } finally {
      if (request === requestRef.current) setSearching(false);
    }
  };

  return (
    <section className="reader-search-panel" aria-label="წიგნში ძებნა">
      <form className="reader-search-form" onSubmit={(event) => { event.preventDefault(); void runSearch(); }}>
        <span className="material-symbols-rounded">search</span>
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="მოძებნეთ სიტყვა ან ფრაზა..."
          aria-label="საძიებო ტექსტი"
        />
        {query && (
          <button type="button" className="reader-search-clear" onClick={() => { setQuery(""); setResults([]); setSearched(false); inputRef.current?.focus(); }} aria-label="ძებნის გასუფთავება">
            <span className="material-symbols-rounded">close</span>
          </button>
        )}
        <button type="submit" className="reader-search-submit" disabled={searching || query.trim().length < 2}>
          {searching ? "ეძებს..." : "ძებნა"}
        </button>
        <button type="button" className="reader-icon-btn" onClick={onClose} aria-label="ძებნის დახურვა">
          <span className="material-symbols-rounded">close</span>
        </button>
      </form>
      <div className="reader-search-meta">
        <span>{searching ? "მთელი წიგნის ტექსტი მოწმდება" : searched ? `${results.length} შედეგი` : "Enter — ძებნა · Esc — დახურვა"}</span>
        <span>⌘ / Ctrl + F</span>
      </div>
      <div className="reader-search-results">
        {!searching && searched && results.length === 0 && (
          <div className="reader-panel-empty"><span className="material-symbols-rounded">search_off</span><p>მსგავსი ტექსტი ვერ მოიძებნა.</p></div>
        )}
        {results.map((result, index) => (
          <button key={`${result.page}-${index}`} onClick={() => onGoToPage(result.page)} className="reader-search-result">
            <span className="reader-search-page">გვ. {result.page}</span>
            <span>{result.snippet}</span>
            <span className="material-symbols-rounded">arrow_forward</span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default ReaderSearch;
