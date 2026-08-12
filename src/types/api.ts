// API 명세서(v2) 기준 타입 정의. 필드명은 명세서의 camelCase 규칙을 그대로 따른다.

export type AnimalGroupCode = "small_dog" | "large_dog" | "cat" | "small_animal" | "bird" | "reptile";

export interface AnimalGroup {
  code: AnimalGroupCode;
  name: string;
}

export type SpaceTypeCode = "living_room" | "bedroom" | "kitchen" | "balcony";

export interface SpaceType {
  code: SpaceTypeCode;
  name: string;
}

export type RiskLevel = "HIGH" | "MEDIUM" | "LOW" | "SAFE";

export type AnalysisStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type AnalysisStage =
  | "FRAME_EXTRACTION"
  | "OBJECT_DETECTION"
  | "OBJECT_TRACKING"
  | "FRAME_SELECTION"
  | "RISK_MARKING"
  | "SCORE_CALCULATION"
  | "ENVIRONMENT_ANALYSIS";

export type RecommendationType = "SAFETY" | "ACTIVITY" | "REST" | "ENVIRONMENT";

// DETECTED: 객체 탐지 12종에 근거 (Pet Fit Score에 반영됨)
// OBSERVED: 이미지 관찰에 근거, 탐지 대상 밖 (예: 화분/약병) - 점수에 반영되지 않음
export type RiskSource = "DETECTED" | "OBSERVED";

export interface PetFitScore {
  total: number;
  safety: number;
  activity: number;
  rest: number;
  environment: number;
}

export interface DetectedObject {
  name: string;
  risk: RiskLevel;
  confidence: number;
  /** 위험 객체(HIGH/MEDIUM/LOW)만 존재, SAFE는 null. 객체 인스턴스별 개별 이미지 */
  markedImage: string | null;
}

export interface RiskFactor {
  text: string;
  source: RiskSource;
}

export interface Recommendation {
  type: RecommendationType;
  text: string;
  priority: number;
  source: RiskSource;
}

export interface AnalysisSummary {
  analysisId: number;
  animalGroup: AnimalGroupCode;
  spaceType: SpaceTypeCode;
  status: AnalysisStatus;
  petFitScore: PetFitScore | null;
  thumbnailImage: string | null;
  canRetry: boolean;
  createdAt: string;
}

export interface AnalysisDetail {
  analysisId: number;
  animalGroup: AnimalGroupCode;
  spaceType: SpaceTypeCode;
  status: AnalysisStatus;
  petFitScore: PetFitScore;
  thumbnailImage: string;
  detectedObjects: DetectedObject[];
  riskFactors: RiskFactor[];
  analysis: string[];
  recommendations: Recommendation[];
  createdAt: string;
  completedAt: string;
}

export interface AnalysisStatusResponse {
  analysisId: number;
  status: AnalysisStatus;
  /** PROCESSING일 때 현재 단계, FAILED일 때 실패한 단계 */
  stage: AnalysisStage | null;
  progress: number;
  retryCount: number;
  canRetry: boolean;
  message: string | null;
}

export interface CreateAnalysisResponse {
  analysisId: number;
  status: AnalysisStatus;
}

export interface RetryAnalysisResponse {
  analysisId: number;
  status: AnalysisStatus;
  retryCount: number;
}

export interface Pagination {
  page: number;
  size: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
}

export interface AnalysisHistoryResponse {
  analyses: AnalysisSummary[];
  pagination: Pagination;
}

// 공통 오류 응답 포맷
export type ApiErrorCode =
  | "DEVICE_ID_REQUIRED"
  | "DEVICE_ID_INVALID"
  | "VIDEO_REQUIRED"
  | "VIDEO_FORMAT_INVALID"
  | "VIDEO_DURATION_INVALID"
  | "VIDEO_TOO_LARGE"
  | "ANIMAL_GROUP_REQUIRED"
  | "ANIMAL_GROUP_UNSUPPORTED"
  | "SPACE_TYPE_REQUIRED"
  | "SPACE_TYPE_INVALID"
  | "PAGE_INVALID"
  | "SIZE_INVALID"
  | "STATUS_INVALID"
  | "ANALYSIS_NOT_FOUND"
  | "ANALYSIS_IN_PROGRESS"
  | "ANALYSIS_NOT_COMPLETED"
  | "ANALYSIS_NOT_DELETABLE"
  | "ANALYSIS_NOT_RETRYABLE"
  | "RETRY_LIMIT_EXCEEDED"
  | "INTERNAL_ERROR"
  | "QUEUE_FULL";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  field: string | null;
  status: AnalysisStatus | null;
}

// 진행 단계(AnalysisStage)를 화면에 보여줄 한글 라벨로 변환
export const STAGE_LABEL: Record<AnalysisStage, string> = {
  FRAME_EXTRACTION: "영상에서 프레임을 추출하고 있어요",
  OBJECT_DETECTION: "공간 속 사물을 탐지하고 있어요",
  OBJECT_TRACKING: "탐지 결과를 정리하고 있어요",
  FRAME_SELECTION: "대표 장면을 고르고 있어요",
  RISK_MARKING: "위험 요소를 표시하고 있어요",
  SCORE_CALCULATION: "Pet Fit Score를 계산하고 있어요",
  ENVIRONMENT_ANALYSIS: "생활환경을 종합 분석하고 있어요",
};

// 단계 진입 시점의 progress(%) - API-006 "단계별 진행률" 표 기준. 서버 값이 오면 그대로 쓰고,
// 이 상수는 참고/폴백 용도로만 사용한다.
export const STAGE_PROGRESS: Record<AnalysisStage, number> = {
  FRAME_EXTRACTION: 10,
  OBJECT_DETECTION: 20,
  OBJECT_TRACKING: 55,
  FRAME_SELECTION: 65,
  RISK_MARKING: 72,
  SCORE_CALCULATION: 78,
  ENVIRONMENT_ANALYSIS: 82,
};

// 실패 단계에 따라 "재촬영" vs "재시도" 중 어느 쪽을 권할지 (API 명세서 표 기준)
export function suggestRetryAction(stage: AnalysisStage | null): "RESHOOT" | "RETRY" {
  if (stage === "FRAME_EXTRACTION" || stage === "OBJECT_DETECTION") return "RESHOOT";
  return "RETRY";
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  HIGH: "고위험",
  MEDIUM: "중위험",
  LOW: "저위험",
  SAFE: "안전",
};

export const SOURCE_LABEL: Record<RiskSource, string> = {
  DETECTED: "AI 탐지",
  OBSERVED: "이미지 관찰",
};

export const ANIMAL_LABEL: Record<AnimalGroupCode, string> = {
  small_dog: "소형견",
  large_dog: "중·대형견",
  cat: "고양이",
  small_animal: "소동물",
  bird: "조류",
  reptile: "파충류",
};

export const SPACE_LABEL: Record<SpaceTypeCode, string> = {
  living_room: "거실",
  bedroom: "침실",
  kitchen: "주방",
  balcony: "베란다",
};
