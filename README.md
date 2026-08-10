# PetSpace AI — Pet Fit 프론트엔드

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

## Capacitor로 모바일 빌드할 때 주의할 점

1. **기기 식별자 저장소 교체**: `src/utils/deviceId.ts`는 지금 `localStorage`를 쓰는데, 이건 앱 데이터 삭제 시
   함께 날아갈 수 있어요. `@capacitor/preferences` 플러그인으로 바꾸는 걸 권장합니다.
2. **카메라 권한**: `CapturePage.tsx`는 웹 표준 `getUserMedia`/`MediaRecorder`를 사용합니다. iOS/Android
   네이티브 셸에서는 `Info.plist`(`NSCameraUsageDescription`)와 `AndroidManifest.xml`(`CAMERA` 권한)에
   권한 문구를 반드시 추가해야 카메라가 열립니다.
3. **동영상 MIME 타입**: `pickSupportedMimeType()`이 `video/mp4` → `video/webm` 순으로 시도합니다.
   iOS WebView는 `video/mp4`를 지원하지 않는 경우가 있어 실기기 테스트가 필요합니다.
4. `npx cap add ios` / `npx cap add android` 실행 후 `npm run build && npx cap sync`로 웹 빌드를 네이티브
   프로젝트에 반영하세요.
