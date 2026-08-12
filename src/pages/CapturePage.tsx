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
  const [permissionError, setPermissionError] = useState<string | null>(null);
  // 브라우저가 video/mp4를 지원하지 않으면 웹으로는 촬영을 진행하지 않고 안내만 보여준다.
  // Capacitor 네이티브 카메라(@capacitor/camera)를 붙이면 이 제약이 사라지므로 임시 조치임.
  const [unsupportedFormat, setUnsupportedFormat] = useState(false);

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
    if (!isMp4Supported()) {
      // MediaRecorder가 video/mp4를 못 만드는 브라우저(주로 웹 프리뷰)에서는
      // WebM으로 몰래 녹화하지 않는다 - 서버는 mp4만 받으므로 VIDEO_FORMAT_INVALID로 이어질 뿐이다.
      setUnsupportedFormat(true);
      return;
    }

    let cancelled = false;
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
      .catch(() => setPermissionError("카메라 접근 권한이 필요해요. 설정에서 권한을 허용해주세요."));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function startRecording() {
    if (!streamRef.current || recording || unsupportedFormat) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current, {
      mimeType: "video/mp4",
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
        {unsupportedFormat
          ? "이 브라우저에서는 아직 촬영이 지원되지 않아요. 곧 앱 자체 카메라로 지원될 예정이에요."
          : (permissionError ?? GUIDE_MESSAGES[guideIndex])}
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
          disabled={recording || !!permissionError || unsupportedFormat}
          aria-label="촬영 시작"
          className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white/80 disabled:opacity-50"
        >
          <span className={`rounded-full bg-secondary-500 ${recording ? "h-6 w-6" : "h-14 w-14"} transition-all`} />
        </button>
        <p className="text-xs text-white/70">
          {unsupportedFormat ? "촬영 기능 준비 중이에요" : recording ? "촬영 중이에요…" : "버튼을 눌러 5~10초간 촬영해주세요"}
        </p>
      </div>
    </div>
  );
}

// video/mp4 녹화 지원 여부. 미지원이면 WebM으로 몰래 전환하지 않고 상위에서 안내 화면을 띄운다.
// TODO: Capacitor 네이티브 카메라(@capacitor/camera)로 교체되면 이 체크 자체가 불필요해짐.
function isMp4Supported(): boolean {
  return typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("video/mp4");
}
