import { getDeviceId } from "@/utils/deviceId";
import type {
  AnalysisDetail,
  AnalysisHistoryResponse,
  AnalysisStatus,
  AnalysisStatusResponse,
  AnimalGroup,
  AnimalGroupCode,
  ApiErrorBody,
  CreateAnalysisResponse,
  RetryAnalysisResponse,
  SpaceType,
  SpaceTypeCode,
} from "@/types/api";

// 실제 배포 시 .env의 VITE_API_BASE_URL로 교체
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://api.petfit.example.com";

// 업로드 전에 막는 용량 상한. 서버 상한(100MB)보다 낮게 잡는다.
//
// 서버와 같은 값으로 두면 안 된다. multipart 로 감싸면 본문이 원본보다 커지므로,
// 경계에 걸친 영상은 클라이언트를 통과했다가 서버에서 거절당한다. 그때는 이미
// 100MB를 다 올린 뒤라 사용자는 한참 기다린 끝에 실패만 본다.
//
// 서버 값이 바뀌면 이 값도 함께 조정한다. (core/constants.py: VIDEO_MAX_BYTES)
export const MAX_VIDEO_BYTES = 95 * 1024 * 1024;

// 공통 오류 응답({code,message,field,status})을 그대로 실어 던진다.
// 호출부는 catch(err) 후 err instanceof ApiError ? err.body.code 로 분기한다.
export class ApiError extends Error {
  status: number;
  body: ApiErrorBody | null;
  constructor(status: number, body: ApiErrorBody | null, message: string) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "X-Device-Id": getDeviceId(),
      ...(init?.headers ?? {}),
    },
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    // 공통 오류 응답 포맷: {code, message, field, status}
    throw new ApiError(res.status, body as ApiErrorBody | null, (body as ApiErrorBody | null)?.message ?? `API 요청 실패 (${res.status}) ${path}`);
  }
  return body as T;
}

// 이미지 경로는 서버 기준 상대경로("/images/...")로 내려오므로 BASE_URL과 조합해서 사용한다.
export function resolveImageUrl(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${BASE_URL}${path}`;
}

// API-001: 분석 가능한 반려동물 그룹 목록 조회
export async function fetchAnimalGroups(): Promise<AnimalGroup[]> {
  const data = await request<{ animals: AnimalGroup[] }>("/animals");
  return data.animals;
}

// API-008: 지원하는 공간 종류 목록 조회
export async function fetchSpaceTypes(): Promise<SpaceType[]> {
  const data = await request<{ spaces: SpaceType[] }>("/spaces");
  return data.spaces;
}

// API-002: 영상 기반 생활환경 분석 요청 (비동기)
// 409 ANALYSIS_IN_PROGRESS / 413 VIDEO_TOO_LARGE / 400 VIDEO_*·ANIMAL_GROUP_* 등은
// ApiError로 던져지므로 호출부에서 err.body.code로 분기해 안내 문구를 고른다.
export async function createAnalysis(
  video: Blob,
  animalGroup: AnimalGroupCode,
  spaceType: SpaceTypeCode
): Promise<CreateAnalysisResponse> {
  // 올리기 전에 막는다. 서버 응답을 기다리면 100MB를 전부 전송한 뒤에야 실패를 안다.
  // 서버가 내려주는 것과 같은 형태로 던져서 호출부의 오류 처리를 그대로 쓴다.
  if (video.size > MAX_VIDEO_BYTES) {
    throw new ApiError(
      413,
      {
        code: "VIDEO_TOO_LARGE",
        message: "영상 용량이 너무 큽니다.",
        field: "video",
        status: null,
      },
      `영상 용량 초과 (${Math.round(video.size / 1024 / 1024)}MB)`
    );
  }

  const form = new FormData();
  form.append("video", video, "capture.mp4");
  form.append("animalGroup", animalGroup);
  form.append("spaceType", spaceType);
  return request<CreateAnalysisResponse>("/analysis", { method: "POST", body: form });
}

// API-006: 분석 진행 상태 조회 (2초 주기 폴링 권장, 최대 대기 180초)
export async function fetchAnalysisStatus(analysisId: number): Promise<AnalysisStatusResponse> {
  return request<AnalysisStatusResponse>(`/analysis/${analysisId}/status`);
}

// API-007: 실패한 분석 재시도 (업로드된 영상을 재사용, 최대 3회)
export async function retryAnalysis(analysisId: number): Promise<RetryAnalysisResponse> {
  return request<RetryAnalysisResponse>(`/analysis/${analysisId}/retry`, { method: "POST" });
}

export interface FetchHistoryParams {
  page?: number;
  size?: number;
  status?: AnalysisStatus;
}

// API-003: 분석 이력 조회 (요청한 기기의 이력만 반환됨, 페이지네이션 기본 20/최대 50)
export async function fetchAnalysisHistory(
  params: FetchHistoryParams = {}
): Promise<AnalysisHistoryResponse> {
  const { page = 1, size = 20, status } = params;
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) query.set("status", status);
  return request<AnalysisHistoryResponse>(`/analysis?${query.toString()}`);
}

// API-004: 분석 결과 상세 조회
// COMPLETED가 아니면 409 ANALYSIS_NOT_COMPLETED가 ApiError로 던져진다 (호출부에서 catch).
export async function fetchAnalysisDetail(analysisId: number): Promise<AnalysisDetail> {
  return request<AnalysisDetail>(`/analysis/${analysisId}`);
}

// API-005: 분석 결과 삭제 (PENDING/PROCESSING 상태는 409 ANALYSIS_NOT_DELETABLE)
export async function deleteAnalysis(analysisId: number): Promise<{ message: string }> {
  return request(`/analysis/${analysisId}`, { method: "DELETE" });
}

// 상태 폴링 헬퍼: 2초 간격, 최대 180초(서버 처리 제한과 동일). 초과 시 실패로 간주(FR-107).
export function pollAnalysisStatus(
  analysisId: number,
  onUpdate: (status: AnalysisStatusResponse) => void,
  onTimeout: () => void
): () => void {
  const INTERVAL_MS = 2000;

  // 서버 처리 제한(180초)보다 길게 잡는다.
  //
  // 같은 값으로 두면 서버가 FAILED로 전환하는 순간 클라이언트도 타임아웃해,
  // 서버가 기록한 실패 사유와 실패 단계를 받지 못한다. 그러면 "재촬영"과
  // "재시도" 중 무엇을 안내할지 정할 수 없어 일반 오류 화면만 뜬다.
  //
  // 폴링 간격이 2초이므로 그보다 넉넉히 둔다.
  const MAX_WAIT_MS = 200_000;
  const startedAt = Date.now();
  let cancelled = false;

  const tick = async () => {
    if (cancelled) return;
    if (Date.now() - startedAt > MAX_WAIT_MS) {
      onTimeout();
      return;
    }
    try {
      const status = await fetchAnalysisStatus(analysisId);
      onUpdate(status);
      if (status.status === "COMPLETED" || status.status === "FAILED") return;
    } catch {
      // 일시적 네트워크 오류는 다음 폴링에서 재시도
    }
    setTimeout(tick, INTERVAL_MS);
  };

  tick();
  return () => {
    cancelled = true;
  };
}
