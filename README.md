# PetFit 프론트엔드

Pet Fit 요구사항정의서/API 명세서 기준으로 만든 React + TypeScript + Tailwind 스캐폴드입니다.
비주얼은 팀에서 확정한 "Warm Organic Modernism" 목업(포레스트 그린 · 테라코타 · 머스타드 · 크림)을 기준으로 구현했습니다.

## 시작하기

```bash
npm install
npm run dev        # http://localhost:5173
```

백엔드가 아직 없어도 `GroupSelectPage`는 폴백 데이터로, 나머지 화면은 API 실패 시 빈 상태로 표시되어
UI 확인이 가능합니다. 실제 서버가 준비되면 `.env.example`을 `.env`로 복사하고 `VITE_API_BASE_URL`을
백엔드 주소로 바꿔주세요.

```bash
npm run build       # 프로덕션 빌드 (dist/)
npm run preview      # 빌드 결과 로컬 확인
```

## 폴더 구조

```
src/
  api/client.ts        API 명세서 v2의 8개 엔드포인트 (X-Device-Id 헤더, ApiError 코드 분기, 재시도/페이지네이션 포함)
  types/api.ts           API 명세서의 모든 Enum·Object 타입 + 라벨 상수(ANIMAL_LABEL/SPACE_LABEL 등)
  utils/deviceId.ts      기기 식별자(UUID v4) 생성·저장 (FR-901/902)
  components/            Button, Card, Header, BottomNav, ScoreGauge(도넛 게이지), RiskCard
  pages/
    GroupSelectPage.tsx  반려동물 그룹 선택 (1단계)
    SpaceSelectPage.tsx   공간 종류 선택 (2단계 - 거실/침실/주방/베란다)
    HomePage.tsx          홈 대시보드
    CapturePage.tsx        카메라 촬영 + 실시간 가이드 문구 (FN-003/004)
    AnalyzingPage.tsx      업로드+폴링(신규 분석) 또는 재시도+폴링(retry) 겸용
    ResultPage.tsx         진단 결과 상세 (API-004, 409 ANALYSIS_NOT_COMPLETED 처리)
    HistoryPage.tsx         분석 이력 (API-003, 페이지네이션 + 실패건 재시도 버튼)
    FailPage.tsx            분석 실패 안내 (실패 단계에 따라 재시도/재촬영 버튼 분기)
```

## 화면 흐름

```
Home → GroupSelect(반려동물 그룹) → SpaceSelect(공간 종류) → Capture → Analyzing → Result
                                                                            └→ (실패 시) FailPage → 재시도 또는 재촬영
History → (실패건) FailPage 없이 바로 재시도 → Analyzing(retry 모드)
```

## API 명세서 v2 반영 사항

- **SpaceType 추가**: 분석 요청에 `animalGroup` 뿐 아니라 `spaceType`(거실/침실/주방/베란다)도 필수라서 그룹선택 다음에 공간선택 단계를 추가했어요. (참고로 최초 목업의 "공간 선택" 화면이 정확히 이 스펙과 맞아떨어졌어요.)
- **공통 오류 응답**: 모든 4xx/5xx가 `{code, message, field, status}` 형식으로 오므로 `ApiError` 클래스가 파싱해서 던지고, 각 페이지에서 `err.body.code`로 분기해 적절한 안내 문구를 보여줘요.
- **재시도(API-007)**: 실패 단계가 `FRAME_EXTRACTION`/`OBJECT_DETECTION`이면 "재촬영"을, 그 외(`SCORE_CALCULATION`/`ENVIRONMENT_ANALYSIS` 등)면 "재시도"를 우선 안내하도록 `suggestRetryAction()`으로 분기했어요. `canRetry`가 true일 때만 재시도 버튼을 보여줍니다.
- **페이지네이션**: 이력 조회는 `page/size` 기반이고 `HistoryPage`에 "더보기" 버튼으로 구현했어요.
- **RiskFactor/markedImage**: 위험요소는 이제 문자열이 아니라 `{text, source}` 객체(AI 탐지 vs 이미지 관찰 구분)이고, 위험 객체는 인스턴스별로 개별 마킹 이미지를 가져서 `RiskCard`에서 객체마다 썸네일을 보여줘요.

## 목업과 달라진 부분 (요구사항정의서 기준으로 조정함)

| 목업 | 이 프로젝트 | 이유 |
| --- | --- | --- |
| 마이페이지(로그인, 반려동물 등록, 뱃지) | 미구현 | 요구사항정의서 MVP 범위에 "회원 기능 ❌" 명시. 기기 식별자(X-Device-Id)로만 이력 분리 |
| 하단 탭 Home / Scan / Profile | 하단 탭 Home / Scan / 이력 | 회원 기능이 없어 Profile 대신 분석 이력 탭으로 대체 |

## 아직 안 되어 있는 것 (다음 작업 후보)

- [ ] `HIGH 등급 개선 가이드` 상세 페이지 (목업 5번째 화면) — RiskCard의 "개선 가이드 보러가기" 클릭 시 이동할 상세 라우트
- [ ] 삭제(API-005) 기능을 이력/상세 화면에 노출
- [ ] 로딩 스켈레톤 UI (현재 ResultPage/HistoryPage는 최소한의 로딩 처리만 있음)
- [ ] 접근성 라이브 리전(폴링 상태 변경 시 스크린리더 안내) 보강
- [ ] 업로드 전 클라이언트 측 영상 길이(3~30초)/용량(100MB) 사전 검증 (현재는 서버 응답의 에러코드로만 안내)

## Capacitor 모바일 빌드

### 순서

`appName` 을 먼저 확정한 뒤 `cap add` 를 실행한다. **`cap add` 는 생성 시점의 이름으로
`strings.xml` 을 만들며, 나중에 바꿔도 `cap sync` 로는 반영되지 않는다.**

```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android

npm run build
npx cap add android
# → AndroidManifest.xml 수정 (아래)
npx cap sync
npx cap open android
```

### 준비물

Capacitor 8 기준이다. 버전이 맞지 않으면 첫 Gradle 동기화에서 멈춘다.

| 항목 | 요구 | 확인 |
| --- | --- | --- |
| Node | **22 이상** | `node -v` |
| **JDK** | **21** | `java -version` |
| Android Studio | SDK Platform **36** 설치 | SDK Manager |
| minSdk | 24 (Android 7.0) | — |

`@capacitor/android` 의 `build.gradle` 이 `JavaVersion.VERSION_21` 을 요구한다.
JDK 17 로 열면 동기화가 실패한다.

### AndroidManifest.xml 에 넣을 것

`android/app/src/main/AndroidManifest.xml`

```xml
<uses-permission android:name="android.permission.CAMERA" />

<application
    android:usesCleartextTraffic="true"
    ... >
```

`usesCleartextTraffic` 은 **개발용이다.** Android 9 이상은 평문 통신을 막으므로 http 로
띄운 백엔드에 요청이 닿지 않는다. 배포 시에는 빼거나 `network_security_config.xml` 로
특정 주소만 허용하도록 좁힌다.

**이 파일은 커밋한다.** 제외하면 다른 팀원이 `cap add` 로 새로 만들 때 설정이 빠져,
카메라가 열리지 않거나 API 호출이 조용히 실패한다.

### 백엔드 주소

`localhost` 는 앱 안에서 **폰 자신**을 가리킨다. PC 의 LAN 주소를 쓴다.

```
VITE_API_BASE_URL=http://192.168.0.10:8000
```

백엔드도 외부 접속을 받아야 한다.

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**환경변수는 빌드 시점에 코드에 박힌다.** `.env` 만 고치고 `cap sync` 하면 반영되지 않는다.

```
.env 수정 → npm run build → npx cap sync
```

### 실기기에서 확인할 순서

| 순서 | 확인 | 실패 시 원인 |
| --- | --- | --- |
| 1 | 앱이 켜지고 화면이 뜨는가 | `webDir` · 웹 빌드 |
| 2 | `/animals` 목록이 채워지는가 | **네트워크 주소 · 평문 통신** |
| 3 | 카메라가 열리는가 | 권한 |
| 4 | `MediaRecorder.isTypeSupported("video/mp4")` | 아래 참고 |
| 5 | 업로드 → 분석 → 결과 | 나머지 |

2번에서 막히는 경우가 가장 많다. **폰 브라우저로 `http://192.168.0.10:8000/animals` 가
열리는지 먼저 확인**하면 원인을 빨리 좁힐 수 있다.

### 남은 문제

1. **동영상 코덱**: `pickSupportedMimeType()` 이 `video/mp4` → `video/webm` 순으로 시도한다.
   백엔드는 **H.264 만 받는다**(`ALLOWED_CODECS = {"h264"}`). WebView 가 `video/mp4` 를
   지원하지 않으면 WebM 으로 녹화되고 업로드가 `400 VIDEO_FORMAT_INVALID` 로 떨어진다.
   네이티브 카메라 플러그인으로 교체하면 해결된다.
2. **기기 식별자 저장소**: `src/utils/deviceId.ts` 는 `localStorage` 를 쓴다. 앱 데이터를
   지우면 함께 날아가고, 회원 기능이 없어 이력을 복구할 수 없다. `@capacitor/preferences`
   로 교체를 권장한다.
3. **폴링 제한 시간**: `client.ts` 의 `MAX_WAIT_MS` 가 서버 처리 제한과 같은 180초다.
   서버가 실패로 전환하는 순간 클라이언트도 타임아웃해 **실패 사유와 단계를 받지 못할 수
   있다.** 조금 더 길게(예: 200초) 두면 "재촬영/재시도" 를 정확히 안내할 수 있다.
4. **오류 코드 누락**: `types/api.ts` 의 `ApiErrorCode` 에 `SPACE_TYPE_REQUIRED` ·
   `SPACE_TYPE_INVALID` 가 없다. 백엔드는 21종, 여기는 19종이다. 런타임은 `body.message`
   를 쓰므로 동작하지만 코드로 분기할 수 없다.
