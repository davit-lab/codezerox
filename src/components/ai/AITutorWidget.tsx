import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AITutorChat from './AITutorChat';

interface AITutorWidgetProps {
  bookId?: string;
}

// Full-screen learning apps and the sign-in page have no room for the button.
const HIDDEN_ON = ['/codelingo', '/hacklingo', '/auth'];

const AITutorWidget = ({ bookId }: AITutorWidgetProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const { pathname } = useLocation();

  // The AI chat is shown to admins only; the server enforces the same rule.
  if (!user || !isAdmin) return null;
  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  return (
    <>
      <button
        type="button"
        className={`ai-widget-toggle ${isOpen ? 'hidden' : ''}`}
        onClick={() => setIsOpen(true)}
        title="CodeZero AI"
        aria-label="CodeZero AI"
      >
        <span className="material-symbols-rounded">psychology</span>
      </button>

      {isOpen && (
        <div className="ai-widget-container open">
          <AITutorChat bookId={bookId} isWidget={true} onClose={() => setIsOpen(false)} />
        </div>
      )}
    </>
  );
};

export default AITutorWidget;
