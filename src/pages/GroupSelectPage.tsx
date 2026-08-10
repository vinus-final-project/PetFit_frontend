import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Button from "@/components/Button";
import { fetchAnimalGroups } from "@/api/client";
import type { AnimalGroup, AnimalGroupCode } from "@/types/api";

// 백엔드가 아직 없을 때도 화면을 확인할 수 있도록 폴백 데이터 (API-001 응답과 동일 형식)
const FALLBACK_GROUPS: AnimalGroup[] = [
  { code: "small_dog", name: "소형견" },
  { code: "large_dog", name: "중·대형견" },
  { code: "cat", name: "고양이" },
];

const GROUP_ICON: Record<AnimalGroupCode, string> = {
  small_dog: "🐕",
  large_dog: "🐕‍🦺",
  cat: "🐈",
  small_animal: "🐹",
  bird: "🦜",
  reptile: "🐢",
};

export default function GroupSelectPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<AnimalGroup[]>(FALLBACK_GROUPS);
  const [selected, setSelected] = useState<AnimalGroupCode | null>(null);

  useEffect(() => {
    fetchAnimalGroups()
      .then(setGroups)
      .catch(() => setGroups(FALLBACK_GROUPS)); // FN-001: 그룹 미선택/조회 실패 시 폴백 유지
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header title="그룹 선택" showBack />

      <main className="flex-1 px-5 pb-8 pt-4">
        <h1 className="font-display text-2xl font-semibold text-ink-900">
          어떤 아이의 공간을
          <br />
          진단할까요?
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          반려동물 그룹에 맞춰 위험 요소 기준과 개선 방법을 다르게 안내해드려요.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {groups.map((g) => {
            const active = selected === g.code;
            return (
              <button
                key={g.code}
                onClick={() => setSelected(g.code)}
                aria-pressed={active}
                className={`flex flex-col items-center gap-2 rounded-xl2 border bg-white py-6 shadow-card transition-colors ${
                  active ? "border-primary-500 ring-1 ring-primary-500" : "border-transparent"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-2xl">
                  {GROUP_ICON[g.code] ?? "🐾"}
                </span>
                <span className="text-[15px] font-semibold text-ink-900">{g.name}</span>
              </button>
            );
          })}
        </div>
      </main>

      <div className="sticky bottom-0 bg-cream px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <Button
          disabled={!selected}
          onClick={() => selected && navigate("/space-select", { state: { animalGroup: selected } })}
        >
          다음
        </Button>
      </div>
    </div>
  );
}
