import { useQuery } from "@tanstack/react-query";
import { getPublicCollegeEvents } from "@/services/notices/noticeService";
import { useUiStore } from "@/stores/uiStore";
import { resolveCampusTheme } from "@/lib/utils/festivalThemes";
import type { CollegeEvent } from "@/types/domain";

export function useSeasonalTheme() {
  const festivalEffectsEnabled = useUiStore((s) => s.festivalEffectsEnabled);
  const festivalThemeOverride = useUiStore((s) => s.festivalThemeOverride);
  const toggleFestivalEffects = useUiStore((s) => s.toggleFestivalEffects);
  const setFestivalThemeOverride = useUiStore((s) => s.setFestivalThemeOverride);

  const { data: events = [] } = useQuery<CollegeEvent[]>({
    queryKey: ["publicCollegeEvents"],
    queryFn: getPublicCollegeEvents,
    staleTime: 60 * 1000,
  });

  const resolved = resolveCampusTheme(new Date(), events, festivalThemeOverride);

  return {
    ...resolved,
    events,
    festivalEffectsEnabled,
    festivalThemeOverride,
    toggleFestivalEffects,
    setFestivalThemeOverride,
  };
}
