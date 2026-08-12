import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { AnimalGroupCode, SpaceTypeCode } from "@/types/api";

// FN-003 실시간 촬영 가이드는 온디바이스 처리이며 서버 통신이 없다.
// 실제 구현에서는 프레임 밝기/구도 분석 결과에 따라 아래 메시지를 동적으로 교체하면 된다.
const GUIDE_MESSAGES = [
  "반려동물이 주로 머무는 공간을 비춰주세요",
  "카메라를 천천히 움직이며 공간 전체를 담아주세요",
  "바닥이 화면에 보이도록 촬영해주세요",
];

const CAPTURE_DURATION_MS = 8000; // FR-103: 약 5~10초 촬영

// 촬영 화질 상한. 기기 기본값을 그대로 쓰면 4K로 찍히는 폰이 많다.
//
// 백엔드가 프레임을 긴 변 1280으로 줄이고 추론은 640 letterbox로 다시 줄인다.
// 4K로 찍어도 화소의 대부분이 버려지고, 업로드 시간과 디코딩 시간만 늘어난다.
//
// 크기도 문제다. 4K 30fps는 30초에 약 180MB로 서버 상한(100MB)을 넘긴다.
// 1080p 30fps면 30초에 43MB로 여유가 있다.
const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: "environment",
  width: { ideal: 1920, max: 1920 },
  height: { ideal: 1080, max: 1080 },
  frameRate: { ideal: 30, max: 30 },
};

// 녹화 비트레이트 상한.
//
// 해상도를 제한해도 인코더가 높은 비트레이트를 고를 수 있다. 방을 천천히 훑는
// 영상이라 움직임이 적어 이 정도면 충분하다. 8초 기준 약 4MB다.
const VIDEO_BITS_PER_SECOND = 4_000_000;

export default function CapturePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { animalGroup, spaceType } = (location.state as
    | { animalGroup?: AnimalGroupCode; spaceType?: SpaceTypeCode }
    | null) ?? {};

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [guideIndex, setGuideIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0); // 0~100, 촬영 진행률(원형 타이머 대체용)
  // 촬영을 시작할 수 없는 사유. 권한 거부와 형식 미지원을 함께 담는다.
  const [blockedReason, setBlockedReason] = useState<string | null>(null);

  // 그룹/공간 미선택 상태로 진입한 경우 방어 (FN-001 예외처리)
  useEffect(() => {
    if (!animalGroup) {
      navigate("/group-select", { replace: true });
    } else if (!spaceType) {
      navigate("/space-select", { replace: true, state: { animalGroup } });
    }
  }, [animalGroup, spaceType, navigate]);

  // 가이드 문구 로테이션
  useEffect(() => {
    const t = setInterval(() => setGuideIndex((i) => (i + 1) % GUIDE_MESSAGES.length), 3200);
    return () => clearInterval(t);
  }, []);

  // 카메라 스트림 연결
  useEffect(() => {
    let cancelled = false;

    // 녹화 형식을 먼저 확인한다. 지원하지 않으면 카메라를 열 이유가 없다.
    if (!pickSupportedMimeType()) {
      setBlockedReason(
        "이 브라우저에서는 촬영을 지원하지 않아요. 다른 브라우저에서 열어주세요."
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: VIDEO_CONSTRAINTS, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setBlockedReason("카메라 접근 권한이 필요해요. 설정에서 권한을 허용해주세요."));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function startRecording() {
    if (!streamRef.current || recording) return;

    const mimeType = pickSupportedMimeType();
    if (!mimeType) return;

    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current, {
      mimeType,
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
      navigate("/analyzing", { state: { mode: "create", animalGroup, spaceType, videoBlob: blob } });
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    setRecording(true);

    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setProgress(Math.min(100, (elapsed / CAPTURE_DURATION_MS) * 100));
      if (elapsed >= CAPTURE_DURATION_MS) {
        clearInterval(timer);
        recorder.stop();
        setRecording(false);
      }
    }, 100);
  }

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-black text-white">
      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/10" />

      {/* 상단 바 */}
      <div className="relative z-10 flex items-center justify-between p-4">
        <button
          onClick={() => navigate(-1)}
          aria-label="닫기"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40"
        >
          ✕
        </button>
        <span className="flex items-center gap-1.5 rounded-pill bg-black/40 px-3 py-1.5 text-[13px] font-medium">
          ✦ 공간 촬영
        </span>
        <span className="h-9 w-9" />
      </div>

      {/* 가이드 문구 */}
      <div className="relative z-10 mx-6 mt-2 rounded-xl2 bg-black/45 px-4 py-3 text-center text-[14px] font-medium leading-snug">
        {blockedReason ?? GUIDE_MESSAGES[guideIndex]}
      </div>

      {/* 가이드 프레임 */}
      <div className="relative z-10 mx-auto mt-6 h-[55%] w-[80%] rounded-2xl border-2 border-dashed border-white/70" />

      <div className="relative z-10 mt-auto flex flex-col items-center gap-4 p-8">
        {recording && (
          <div className="h-1 w-48 overflow-hidden rounded-pill bg-white/30">
            <div className="h-full bg-secondary-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
        <button
          onClick={startRecording}
          disabled={recording || !!blockedReason}
          aria-label="촬영 시작"
          className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white/80 disabled:opacity-50"
        >
          <span className={`rounded-full bg-secondary-500 ${recording ? "h-6 w-6" : "h-14 w-14"} transition-all`} />
        </button>
        <p className="text-xs text-white/70">{recording ? "촬영 중이에요…" : "버튼을 눌러 5~10초간 촬영해주세요"}</p>
      </div>
    </div>
  );
}

// 녹화 형식을 고른다. **WebM으로 물러서지 않는다.**
//
// 백엔드는 H.264만 받는다(ALLOWED_CODECS = {"h264"}). WebM으로 녹화하면 촬영은
// 되지만 업로드가 400 VIDEO_FORMAT_INVALID로 떨어지고, 사용자는 촬영을 마친 뒤에야
// 실패를 본다. 원인도 알 수 없다. 지원하지 않으면 아예 시작하지 않는 편이 낫다.
//
// 크롬 계열은 2024년부터 MP4 녹화를 지원한다. Firefox는 아직 WebM만 지원한다.
function pickSupportedMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;

  const candidates = ["video/mp4", "video/mp4;codecs=avc1.42E01E"];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return null;
}
