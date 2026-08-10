import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Button from "@/components/Button";
import { fetchSpaceTypes } from "@/api/client";
import type { AnimalGroupCode, SpaceType, SpaceTypeCode } from "@/types/api";

// API-008 응답과 동일 형식의 폴백 (백엔드 연결 전에도 화면 확인 가능)
const FALLBACK_SPACES: SpaceType[] = [
  { code: "living_room", name: "거실" },
  { code: "bedroom", name: "침실" },
  { code: "kitchen", name: "주방" },
  { code: "balcony", name: "베란다" },
];

const SPACE_ICON: Record<SpaceTypeCode, string> = {
  living_room: "🛋️",
  bedroom: "🛏️",
  kitchen: "🍽️",
  balcony: "🪴",
};

export default function SpaceSelectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const animalGroup = (location.state as { animalGroup?: AnimalGroupCode } | null)?.animalGroup;

  const [spaces, setSpaces] = useState<SpaceType[]>(FALLBACK_SPACES);
  const [selected, setSelected] = useState<SpaceTypeCode | null>(null);

  useEffect(() => {
    if (!animalGroup) {
      navigate("/group-select", { replace: true });
    }
  }, [animalGroup, navigate]);

  useEffect(() => {
    fetchSpaceTypes()
      .then(setSpaces)
      .catch(() => setSpaces(FALLBACK_SPACES));
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <Header title="공간 선택" showBack />

      <main className="flex-1 px-5 pb-8 pt-4">
        <h1 className="font-display text-2xl font-semibold text-ink-900">어느 공간을 진단할까요?</h1>
        <p className="mt-2 text-sm text-ink-500">
          공간마다 살펴보는 위험 기준이 달라요. 침실·주방 등 반려동물이 머무는 곳을 골라주세요.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {spaces.map((s) => {
            const active = selected === s.code;
            return (
              <button
                key={s.code}
                onClick={() => setSelected(s.code)}
                aria-pressed={active}
                className={`flex flex-col items-center gap-2 rounded-xl2 border bg-white py-6 shadow-card transition-colors ${
                  active ? "border-primary-500 ring-1 ring-primary-500" : "border-transparent"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-2xl">
                  {SPACE_ICON[s.code] ?? "🏠"}
                </span>
                <span className="text-[15px] font-semibold text-ink-900">{s.name}</span>
              </button>
            );
          })}
        </div>
      </main>

      <div className="sticky bottom-0 bg-cream px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <Button
          disabled={!selected || !animalGroup}
          onClick={() =>
            selected &&
            animalGroup &&
            navigate("/capture", { state: { animalGroup, spaceType: selected } })
          }
        >
          촬영 시작하기
        </Button>
      </div>
    </div>
  );
}
