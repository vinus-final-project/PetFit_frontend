import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Button from "@/components/Button";
import BottomNav from "@/components/BottomNav";
import { fetchAnalysisHistory, resolveImageUrl } from "@/api/client";
import type { AnalysisSummary } from "@/types/api";

const TIPS = [
  { icon: "🔌", title: "전선 정리 노하우", desc: "노출된 전선, 이렇게 정리하세요" },
  { icon: "🐾", title: "미끄럼 방지 팁", desc: "발바닥 건강을 지키는 바닥 관리" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [recent, setRecent] = useState<AnalysisSummary[]>([]);

  useEffect(() => {
    fetchAnalysisHistory({ page: 1, size: 5 })
      .then((res) => setRecent(res.analyses))
      .catch(() => setRecent([]));
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header showLogo title="PetSpace AI" right={<BellIcon />} />

      <main className="flex-1 space-y-8 px-5 pb-6 pt-2">
        {/* 히어로 */}
        <section
          className="relative flex h-40 items-end overflow-hidden rounded-xl2 bg-gradient-to-br from-primary-300 to-primary-600 p-4"
          role="img"
          aria-label="반려동물과 함께하는 거실 공간"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <p className="relative font-display text-[15px] font-medium leading-snug text-white">
            우리 아이가 뛰노는 이 공간,
            <br />
            안전한지 30초 만에 확인해보세요
          </p>
        </section>

        <Button onClick={() => navigate("/group-select")}>+ 새로운 공간 진단하기</Button>

        {/* 최근 리포트 */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink-900">최근 진단 리포트</h2>
            <button onClick={() => navigate("/history")} className="text-xs font-medium text-primary-700">
              전체보기
            </button>
          </div>

          {recent.length === 0 ? (
            <p className="rounded-xl2 bg-white p-5 text-center text-sm text-ink-500 shadow-card">
              아직 진단 기록이 없어요. 첫 진단을 시작해보세요!
            </p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {recent.map((r) => (
                <button
                  key={r.analysisId}
                  onClick={() => navigate(`/result/${r.analysisId}`)}
                  className="w-40 shrink-0 overflow-hidden rounded-xl2 bg-white text-left shadow-card"
                >
                  <div className="relative h-24 w-full bg-cream-200">
                    {r.thumbnailImage && (
                      <img src={resolveImageUrl(r.thumbnailImage) ?? undefined} alt="" className="h-full w-full object-cover" />
                    )}
                    {r.status !== "COMPLETED" && (
                      <span className="absolute right-2 top-2 rounded-pill bg-tertiary-500 px-2 py-0.5 text-[10px] font-semibold text-ink-900">
                        분석중
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-ink-900">
                      {r.petFitScore ? `${r.petFitScore.total}점` : "진단중"}
                    </p>
                    <p className="text-xs text-ink-500">{new Date(r.createdAt).toLocaleDateString("ko-KR")}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Quick Tips */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">Quick Tips</h2>
          <div className="grid grid-cols-2 gap-3">
            {TIPS.map((t) => (
              <div key={t.title} className="rounded-xl2 bg-cream-100 p-4">
                <span className="text-xl">{t.icon}</span>
                <p className="mt-2 text-[13px] font-medium leading-snug text-ink-900">{t.title}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3a5 5 0 0 0-5 5v3.2c0 .5-.2 1-.5 1.4L5 14.5c-.6.7-.1 1.8.8 1.8h12.4c.9 0 1.4-1.1.8-1.8l-1.5-1.9c-.3-.4-.5-.9-.5-1.4V8a5 5 0 0 0-5-5Z"
        stroke="#4A4A43"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M10 19a2 2 0 0 0 4 0" stroke="#4A4A43" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
