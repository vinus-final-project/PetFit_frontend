import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Card from "@/components/Card";
import BottomNav from "@/components/BottomNav";
import { fetchAnalysisHistory, resolveImageUrl } from "@/api/client";
import { ANIMAL_LABEL, SPACE_LABEL, type AnalysisStatus, type AnalysisSummary } from "@/types/api";

const STATUS_LABEL: Record<AnalysisStatus, string> = {
  PENDING: "대기중",
  PROCESSING: "분석중",
  COMPLETED: "완료",
  FAILED: "실패",
};

const PAGE_SIZE = 20;

export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AnalysisSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);

  function loadPage(nextPage: number, replace: boolean) {
    setLoading(true);
    fetchAnalysisHistory({ page: nextPage, size: PAGE_SIZE })
      .then((res) => {
        setItems((prev) => (replace ? res.analyses : [...prev, ...res.analyses]));
        setHasNext(res.pagination.hasNext);
        setPage(res.pagination.page);
      })
      .catch(() => {
        if (replace) setItems([]);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadPage(1, true);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header showLogo title="분석 이력" />

      <main className="flex-1 space-y-3 px-5 pb-6 pt-2">
        {loading && items.length === 0 && <p className="pt-10 text-center text-sm text-ink-500">불러오는 중…</p>}

        {!loading && items.length === 0 && (
          <p className="pt-10 text-center text-sm text-ink-500">아직 진단 이력이 없어요.</p>
        )}

        {items.map((item) => {
          const thumb = resolveImageUrl(item.thumbnailImage);
          return (
            <Card key={item.analysisId} className="flex items-center gap-3">
              <button
                onClick={() => item.status === "COMPLETED" && navigate(`/result/${item.analysisId}`)}
                className="flex flex-1 items-center gap-3 text-left"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl2 bg-cream-200">
                  {thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="text-[14px] font-semibold text-ink-900">
                    {SPACE_LABEL[item.spaceType]} · {ANIMAL_LABEL[item.animalGroup]}
                  </p>
                  <p className="text-xs text-ink-500">
                    {new Date(item.createdAt).toLocaleDateString("ko-KR")} · {STATUS_LABEL[item.status]}
                  </p>
                </div>
                {item.petFitScore && (
                  <span className="font-display text-lg font-semibold text-primary-700">
                    {item.petFitScore.total}
                  </span>
                )}
              </button>

              {item.status === "FAILED" && item.canRetry && (
                <button
                  onClick={() =>
                    navigate("/analyzing", { state: { mode: "retry", analysisId: item.analysisId } })
                  }
                  className="shrink-0 rounded-pill border border-primary-500 px-3 py-1.5 text-xs font-semibold text-primary-700"
                >
                  재시도
                </button>
              )}
            </Card>
          );
        })}

        {hasNext && (
          <button
            onClick={() => loadPage(page + 1, false)}
            disabled={loading}
            className="w-full rounded-pill border border-cream-300 py-3 text-sm font-medium text-ink-500 disabled:opacity-50"
          >
            {loading ? "불러오는 중…" : "더보기"}
          </button>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
