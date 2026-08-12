import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ScoreGauge from "@/components/ScoreGauge";
import {
  ApiError,
  MAX_VIDEO_BYTES,
  createAnalysis,
  pollAnalysisStatus,
  retryAnalysis,
} from "@/api/client";
import { STAGE_LABEL, type AnalysisStage, type AnimalGroupCode, type SpaceTypeCode } from "@/types/api";

type LocationState =
  | { mode: "create"; animalGroup: AnimalGroupCode; spaceType: SpaceTypeCode; videoBlob: Blob }
  | { mode: "retry"; analysisId: number };

// 400/413 등 업로드 자체가 거부된 경우 보여줄 안내 문구 (ApiErrorCode 기준)
const UPLOAD_ERROR_MESSAGE: Record<string, string> = {
  VIDEO_REQUIRED: "영상이 첨부되지 않았어요. 다시 촬영해주세요.",
  VIDEO_FORMAT_INVALID: "지원하지 않는 영상 형식이에요. 다시 촬영해주세요.",
  VIDEO_DURATION_INVALID: "촬영 길이가 3~30초를 벗어났어요. 다시 촬영해주세요.",
  // 숫자를 직접 적지 않는다. 상한이 바뀌면 안내 문구만 옛 값으로 남는다.
  VIDEO_TOO_LARGE: `영상 용량이 너무 커요(${Math.round(
    MAX_VIDEO_BYTES / 1024 / 1024
  )}MB 초과). 더 짧게 촬영해주세요.`,
  ANIMAL_GROUP_UNSUPPORTED: "아직 지원하지 않는 반려동물 그룹이에요.",
  SPACE_TYPE_REQUIRED: "공간 종류가 선택되지 않았어요. 다시 선택해주세요.",
  SPACE_TYPE_INVALID: "지원하지 않는 공간 종류예요. 다시 선택해주세요.",
  ANALYSIS_IN_PROGRESS: "이미 진행 중인 분석이 있어요. 완료 후 다시 시도해주세요.",
  QUEUE_FULL: "지금 요청이 몰려 있어요. 잠시 후 다시 시도해주세요.",
  ANALYSIS_NOT_RETRYABLE: "이미 완료된 분석이라 재시도할 수 없어요.",
  RETRY_LIMIT_EXCEEDED: "재시도 횟수를 모두 사용했어요. 다시 촬영해주세요.",
};

export default function AnalyzingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<AnalysisStage | null>(null);
  const cancelPollRef = useRef<() => void>();

  useEffect(() => {
    if (!state) {
      navigate("/group-select", { replace: true });
      return;
    }

    let cancelled = false;

    const startPolling = (analysisId: number) => {
      cancelPollRef.current = pollAnalysisStatus(
        analysisId,
        (status) => {
          setProgress(status.progress);
          setStage(status.stage);
          if (status.status === "COMPLETED") {
            navigate(`/result/${analysisId}`, { replace: true });
          } else if (status.status === "FAILED") {
            navigate("/capture/failed", {
              replace: true,
              state: {
                message: status.message ?? "분석에 실패했습니다.",
                stage: status.stage,
                canRetry: status.canRetry,
                analysisId,
              },
            });
          }
        },
        () => {
          // FR-107: 클라이언트 최대 대기시간(180초) 초과 시 실패로 간주
          navigate("/capture/failed", {
            replace: true,
            state: { message: "분석 시간이 초과되었어요. 다시 촬영해주세요.", canRetry: false },
          });
        }
      );
    };

    if (state.mode === "create") {
      createAnalysis(state.videoBlob, state.animalGroup, state.spaceType)
        .then(({ analysisId }) => !cancelled && startPolling(analysisId))
        .catch((err) => {
          if (cancelled) return;
          const code = err instanceof ApiError ? err.body?.code : undefined;
          navigate("/capture/failed", {
            replace: true,
            state: {
              message: (code && UPLOAD_ERROR_MESSAGE[code]) ?? "영상 업로드에 실패했어요. 네트워크 상태를 확인해주세요.",
              canRetry: false,
            },
          });
        });
    } else {
      retryAnalysis(state.analysisId)
        .then(() => !cancelled && startPolling(state.analysisId))
        .catch((err) => {
          if (cancelled) return;
          const code = err instanceof ApiError ? err.body?.code : undefined;
          navigate("/capture/failed", {
            replace: true,
            state: {
              message: (code && UPLOAD_ERROR_MESSAGE[code]) ?? "재시도 요청에 실패했어요.",
              canRetry: false,
            },
          });
        });
    }

    return () => {
      cancelled = true;
      cancelPollRef.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-cream px-8 text-center">
      <ScoreGauge value={progress} indeterminate={progress === 0} size={140} />
      <div>
        <p className="font-display text-lg font-semibold text-ink-900">공간을 분석하고 있어요</p>
        <p className="mt-1 text-sm text-ink-500">{stage ? STAGE_LABEL[stage] : "분석을 준비하고 있어요"}</p>
      </div>
      <p className="text-xs text-ink-300">보통 30초 이내로 완료돼요. 화면을 벗어나지 않아도 계속 진행돼요.</p>
    </div>
  );
}
