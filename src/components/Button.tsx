import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "outline" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    "bg-primary-700 text-cream hover:bg-primary-800 active:bg-primary-900 disabled:bg-primary-200 disabled:text-primary-400",
  outline:
    "bg-transparent border border-secondary-500 text-secondary-600 hover:bg-secondary-50 disabled:opacity-40",
  ghost: "bg-transparent text-ink-700 hover:bg-cream-200",
};

export default function Button({
  variant = "primary",
  fullWidth = true,
  icon,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center gap-2 rounded-pill px-6 py-3.5",
        "text-[15px] font-semibold tracking-tight transition-colors duration-150",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600",
        fullWidth ? "w-full" : "",
        VARIANT_CLASS[variant],
        className,
      ].join(" ")}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
