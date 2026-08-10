import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "홈", icon: HomeIcon, end: true },
  { to: "/history", label: "이력", icon: HistoryIcon, end: false },
] as const;

export default function BottomNav() {
  return (
    <nav className="sticky bottom-0 z-10 flex items-center justify-around border-t border-cream-200 bg-white px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {ITEMS.slice(0, 1).map((item) => (
        <NavItem key={item.to} {...item} />
      ))}

      {/* 중앙 촬영 버튼 - 목업의 강조된 원형 Scan 버튼 재현 */}
      <NavLink to="/capture" aria-label="공간 촬영 시작" className="-mt-6 flex flex-col items-center gap-1">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-700 text-cream shadow-floating">
          <CameraIcon />
        </span>
        <span className="text-[11px] font-medium text-primary-700">촬영</span>
      </NavLink>

      {ITEMS.slice(1).map((item) => (
        <NavItem key={item.to} {...item} />
      ))}
    </nav>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string;
  label: string;
  icon: (props: { active: boolean }) => JSX.Element;
  end: boolean;
}) {
  return (
    <NavLink to={to} end={end} className="flex flex-col items-center gap-1 px-4 py-1">
      {({ isActive }) => (
        <>
          <Icon active={isActive} />
          <span className={`text-[11px] font-medium ${isActive ? "text-primary-700" : "text-ink-500"}`}>
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8.5Z"
        stroke={active ? "#47634A" : "#7A7A70"}
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={active ? "#DCE7DD" : "none"}
      />
    </svg>
  );
}

function HistoryIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4"
        stroke={active ? "#47634A" : "#7A7A70"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 8v4l3 2" stroke={active ? "#47634A" : "#7A7A70"} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="7" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 7l1.6-2.5h4.8L16 7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="13.5" r="3.4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
