import type { HTMLAttributes } from "react";

export default function Card({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-xl2 bg-white p-4 shadow-card ${className}`} {...rest}>
      {children}
    </div>
  );
}
