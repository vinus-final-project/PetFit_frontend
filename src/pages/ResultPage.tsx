import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "@/components/Header";
import Card from "@/components/Card";
import ScoreGauge from "@/components/ScoreGauge";
import RiskCard from "@/components/RiskCard";
import { ApiError, fetchAnalysisDetail, resolveImageUrl } from "@/api/client";
import { ANIMAL_LABEL, SOURCE_LABEL, SPACE_LABEL, type AnalysisDetail, type RiskLevel } from "@/types/api";

const SCORE_ROWS: { key: keyof AnalysisDetail["petFitScore"]; label: string }[] = [
  { key: "safety", label: "안전성" },
  { key: "activity", label: "활동성" },
  { key: "rest", label: "휴식환경" },
  { key: "environment", label: "생활환경" },
];

function scoreBadge(total: number): { text: string; className: string } {
  if (total >= 80) return { text: "Good", className: "bg-primary-100 text-primary-800" };
  if (total >= 50) return { text: "Needs Improvement", className: "bg-tertiary-100 text-[#8A6A1F]" };
  return { text: "위험", className: "bg-risk-high/10 text-risk-high" };
}

type ViewState = { kind: "loading" } | { kind: "pending" } | { kind: "ready"; detail: AnalysisDetail } | { kind: "error" };

export default function ResultPage() {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  useEffect(() => {
    if (!analysisId) return;
    fetchAnalysisDetail(Number(analysisId))
      .then((detail) => setView({ kind: "ready", detail }))
      .catch((err) => {
        // 409 ANALYSIS_NOT_COMPLETED: 아직 분석 중인 상태로 결과 페이지에 들어온 경우
        if (err instanceof ApiError && err.body?.code === "ANALYSIS_NOT_COMPLETED") {
          setView({ kind: "pending" });
        } else {
          setView({ kind: "error" });
        }
      });
  }, [analysisId]);

  if (view.kind === "pending") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-cream px-8 text-center">
        <p className="font-display text-lg font-semibold text-ink-900">아직 분석이 진행 중이에요</p>
        <button onClick={() => navigate("/history")} className="text-sm font-medium text-primary-700">
          이력으로 돌아가기
        </button>
      </div>
    );
  }

  if (view.kind === "error") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-cream px-8 text-center">
        <p className="font-display text-lg font-semibold text-ink-900">결과를 불러오지 못했어요</p>
        <button onClick={() => navigate("/history")} className="text-sm font-medium text-primary-700">
          이력으로 돌아가기
        </button>
      </div>
    );
  }

  if (view.kind === "loading") {
    return <div className="min-h-dvh bg-cream" />; // 로딩 스켈레톤은 필요 시 추가
  }

  const { detail } = view;
  const badge = scoreBadge(detail.petFitScore.total);
  const objectsByRisk = groupBy(detail.detectedObjects, (o) => o.risk);
  const thumbnail = resolveImageUrl(detail.thumbnailImage);

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header showLogo title="PetSpace AI" showBack />

      <main className="flex-1 space-y-6 px-5 pb-10 pt-2">
        <Card className="flex flex-col items-center text-center">
          <p className="text-xs font-medium text-ink-500">
            {SPACE_LABEL[detail.spaceType]} · {ANIMAL_LABEL[detail.animalGroup]}
          </p>
          <h1 className="mt-1 font-display text-xl font-semibold text-ink-900">진단 결과</h1>
          <span className={`mt-2 rounded-pill px-3 py-1 text-xs font-semibold ${badge.className}`}>
            {badge.text}
          </span>

          <div className="mt-4">
            <ScoreGauge value={detail.petFitScore.total} label="Total Pet Fit Score" />
          </div>

          <div className="mt-5 grid w-full grid-cols-4 gap-2">
            {SCORE_ROWS.map((row) => (
              <div key={row.key} className="rounded-xl2 bg-cream-100 py-2">
                <p className="text-[15px] font-semibold text-ink-900">
                  {detail.petFitScore[row.key] as number}
                </p>
                <p className="text-[11px] text-ink-500">{row.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-ink-300">
            {SPACE_LABEL[detail.spaceType]} 기준 점수예요. 다른 공간과는 직접 비교할 수 없어요.
          </p>

          {detail.analysis.length > 0 && (
            <p className="mt-4 text-[13px] leading-relaxed text-ink-700">{detail.analysis.join(" ")}</p>
          )}
        </Card>

        {thumbnail && (
          <Card className="overflow-hidden p-0">
            <img src={thumbnail} alt="공간 대표 이미지" className="w-full object-cover" />
          </Card>
        )}

        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">Key Findings</h2>
          <div className="space-y-3">
            {(["HIGH", "MEDIUM", "LOW"] as RiskLevel[])
              .filter((level) => objectsByRisk[level]?.length)
              .map((level, idx) => (
                <RiskCard
                  key={level}
                  level={level}
                  objects={objectsByRisk[level] ?? []}
                  // 위험요소 문구는 첫 카드(가장 높은 위험도)에만 모아 보여준다
                  findings={idx === 0 ? detail.riskFactors : []}
                />
              ))}
          </div>
        </section>

        {detail.recommendations.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">개선 방법</h2>
            <ul className="space-y-2">
              {[...detail.recommendations]
                .sort((a, b) => a.priority - b.priority)
                .map((rec) => (
                  <Card key={`${rec.type}-${rec.priority}`} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700">
                      {rec.priority}
                    </span>
                    <p className="flex-1 text-[14px] leading-relaxed text-ink-900">{rec.text}</p>
                    <span className="mt-0.5 shrink-0 rounded-pill bg-cream-200 px-1.5 py-0.5 text-[10px] text-ink-500">
                      {SOURCE_LABEL[rec.source]}
                    </span>
                  </Card>
                ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function groupBy<T, K extends string>(items: T[], keyFn: (item: T) => K): Partial<Record<K, T[]>> {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    (acc[key] ??= []).push(item);
    return acc;
  }, {} as Partial<Record<K, T[]>>);
}
