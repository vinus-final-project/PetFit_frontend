// FR-901/902: 앱 최초 실행 시 UUID v4를 생성해 로컬에 저장하고,
// /analysis로 시작하는 모든 요청에 X-Device-Id 헤더로 실어 보낸다.
//
// 웹 프리뷰에서는 localStorage를 쓰지만, 실제 Capacitor 앱으로 빌드할 때는
// 앱 재설치 시에도 최대한 유지되도록 @capacitor/preferences 플러그인으로 교체하는 걸 권장한다.
// (localStorage는 앱 데이터 초기화 시 함께 날아갈 수 있음)

const STORAGE_KEY = "petfit_device_id";

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // 구형 WebView 대비 폴백
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getDeviceId(): string {
  let id = localStorage.getItem(STORAGE_KEY);
  if (!id) {
    id = generateUuidV4();
    localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}
