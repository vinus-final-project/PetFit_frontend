import { resolveImageUrl } from "@/api/client";
import type { DetectedObject, RiskFactor, RiskLevel } from "@/types/api";
import { RISK_LABEL, SOURCE_LABEL } from "@/types/api";

const BORDER_COLOR: Record<RiskLevel, string> = {
  HIGH: "border-l-risk-high",
  MEDIUM: "border-l-risk-medium",
  LOW: "border-l-risk-low",
  SAFE: "border-l-cream-300",
};

const BADGE_CLASS: Record<RiskLevel, string> = {
  HIGH: "bg-risk-high/10 text-risk-high",
  MEDIUM: "bg-risk-medium/15 text-[#8A6A1F]",
  LOW: "bg-risk-low/10 text-primary-700",
  SAFE: "bg-cream-200 text-ink-500",
};

interface RiskCardProps {
  level: RiskLevel;
  objects: DetectedObject[];
  /** HIGH 카드 등 대표 카드에만 위험요소 문구를 함께 보여줄 때 전달 */
  findings?: RiskFactor[];
  onViewGuide?: () => void;
}

export default function RiskCard({ level, objects, findings = [], onViewGuide }: RiskCardProps) {
  return (
    <div className={`rounded-xl2 border-l-4 bg-white p-4 shadow-card ${BORDER_COLOR[level]}`}>
      <span className={`inline-block rounded-pill px-2.5 py-1 text-xs font-semibold ${BADGE_CLASS[level]}`}>
        {RISK_LABEL[level]} 요소
      </span>

      {/* 탐지 객체 - 위험 객체는 인스턴스별 개별 마킹 이미지를 함께 보여준다 */}
      <ul className="mt-3 space-y-2">
        {objects.map((obj, i) => {
          const img = resolveImageUrl(obj.markedImage);
          return (
            <li key={`${obj.name}-${i}`} className="flex items-center gap-3 text-sm text-ink-900">
              {img && (
                <img
                  src={img}
                  alt={`${obj.name} 위치`}
                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                />
              )}
              <div className="flex-1">
                <span className="font-medium">{obj.name}</span>
                <span className="ml-2 text-xs text-ink-500">신뢰도 {Math.round(obj.confidence * 100)}%</span>
              </div>
            </li>
          );
        })}
      </ul>

      {findings.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {findings.map((f, i) => (
            <li key={i} className="flex items-start gap-1.5 text-[13px] leading-relaxed text-ink-700">
              <span className="flex-1">{f.text}</span>
              <span className="mt-0.5 shrink-0 rounded-pill bg-cream-200 px-1.5 py-0.5 text-[10px] text-ink-500">
                {SOURCE_LABEL[f.source]}
              </span>
            </li>
          ))}
        </ul>
      )}

      {onViewGuide && level !== "SAFE" && (
        <button
          onClick={onViewGuide}
          className={`mt-3 w-full rounded-pill border py-2 text-sm font-semibold ${
            level === "HIGH"
              ? "border-risk-high text-risk-high"
              : level === "MEDIUM"
                ? "border-risk-medium text-[#8A6A1F]"
                : "border-primary-500 text-primary-700"
          }`}
        >
          개선 가이드 보러가기
        </button>
      )}
    </div>
  );
}
