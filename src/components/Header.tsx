import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

interface HeaderProps {
  title?: ReactNode;
  showBack?: boolean;
  showLogo?: boolean;
  right?: ReactNode;
}

export default function Header({ title, showBack, showLogo, right }: HeaderProps) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between bg-cream/90 px-4 backdrop-blur">
      <div className="flex w-10 items-center">
        {showBack && (
          <button
            aria-label="뒤로 가기"
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-700 hover:bg-cream-200"
          >
            <ChevronLeftIcon />
          </button>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center gap-1.5">
        {showLogo && <PawIcon className="h-4 w-4 text-primary-700" />}
        {title && (
          <span className="font-display text-[17px] font-semibold text-primary-800">{title}</span>
        )}
      </div>

      <div className="flex w-10 items-center justify-end">{right}</div>
    </header>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PawIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="6" cy="9" r="2.2" />
      <circle cx="12" cy="6" r="2.4" />
      <circle cx="18" cy="9" r="2.2" />
      <path d="M12 12c-3.3 0-6 2.2-6 5.1 0 1.7 1.4 2.9 3 2.4 1-.3 2-.7 3-.7s2 .4 3 .7c1.6.5 3-.7 3-2.4 0-2.9-2.7-5.1-6-5.1z" />
    </svg>
  );
}
