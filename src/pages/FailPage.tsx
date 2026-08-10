import { useLocation, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Button from "@/components/Button";
import Card from "@/components/Card";
import { STAGE_LABEL, suggestRetryAction, type AnalysisStage } from "@/types/api";

interface FailState {
  message?: string;
  stage?: AnalysisStage | null;
  canRetry?: boolean;
  analysisId?: number;
}

export default function FailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { message, stage, canRetry, analysisId } = (location.state as FailState | null) ?? {};

  const action = suggestRetryAction(stage ?? null);
  const showRetryButton = Boolean(canRetry && analysisId && action === "RETRY");

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header showLogo title="PetSpace AI" showBack />

      <main className="flex flex-1 flex-col justify-center px-5 pb-10">
        <Card className="flex flex-col items-center px-6 py-10 text-center">
          <span className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-cream-100 text-5xl">
            🐶
          </span>
          <h1 className="font-display text-xl font-semibold text-ink-900">진단에 실패했습니다</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-500">
            {message ?? "분석에 실패했어요. 조금 더 밝은 곳에서 다시 촬영해보세요."}
          </p>
          {stage && (
            <p className="mt-1 text-xs text-ink-300">실패 지점: {STAGE_LABEL[stage]}</p>
          )}

          <div className="mt-8 w-full space-y-3">
            {showRetryButton && (
              <Button onClick={() => navigate("/analyzing", { state: { mode: "retry", analysisId } })}>
                다시 시도하기
              </Button>
            )}
            <Button
              variant={showRetryButton ? "outline" : "primary"}
              onClick={() => navigate("/group-select")}
            >
              다시 촬영하기
            </Button>
            <Button variant="ghost" onClick={() => navigate("/")}>
              홈으로 가기
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
