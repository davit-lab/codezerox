import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AITutorChat from './AITutorChat';
import logo from '@/assets/logo.png';
import './chat.css';

interface AITutorWidgetProps {
  bookId?: string;
}

// Full-screen learning apps and the sign-in page have no room for the button.
const HIDDEN_ON = ['/codelingo', '/hacklingo', '/auth', '/ai-tutor', '/reader'];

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
        className="cz-ai-widget-button"
        style={{ display: isOpen ? 'none' : undefined }}
        onClick={() => setIsOpen(true)}
        title="CodeZero AI"
        aria-label="CodeZero AI"
      >
        <img src={logo} alt="" /><span>AI</span>
      </button>

      {isOpen && (
        <div className="cz-ai-widget-window">
          <AITutorChat bookId={bookId} isWidget={true} onClose={() => setIsOpen(false)} />
        </div>
      )}
    </>
  );
};

export default AITutorWidget;
