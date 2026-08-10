interface ScoreGaugeProps {
  /** 0~100 */
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  /** 진행중 애니메이션(스피너)으로 표시할지 여부 - 분석중 화면에서 사용 */
  indeterminate?: boolean;
}

// 점수 구간별 색상 - 목업의 다크 옐로우~그린 게이지 톤을 점수대에 맞게 확장
function colorForScore(value: number): string {
  if (value >= 80) return "#47634A"; // primary-700 (양호)
  if (value >= 50) return "#D9B33E"; // tertiary-600 (주의)
  return "#D64545"; // risk-high (위험)
}

export default function ScoreGauge({
  value,
  size = 148,
  strokeWidth = 12,
  label,
  indeterminate = false,
}: ScoreGaugeProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className={indeterminate ? "animate-spin" : ""} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#E9E4D8" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colorForScore(clamped)}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={indeterminate ? circumference * 0.75 : offset}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      {!indeterminate && (
        <div className="absolute flex flex-col items-center">
          <span className="font-display text-4xl font-semibold text-ink-900">{Math.round(clamped)}</span>
          {label && <span className="mt-0.5 text-xs text-ink-500">{label}</span>}
        </div>
      )}
    </div>
  );
}
