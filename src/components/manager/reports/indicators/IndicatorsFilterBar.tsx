"use client";

import { useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";

import { FilterButton } from "@/components/ui/FilterButton";
import {
  getReportPeriodLabel,
  getReportStatusLabel,
  hasActiveReportFilters,
  REPORT_PERIOD_OPTIONS,
  REPORT_STATUS_OPTIONS,
} from "@/controllers/manager/reports.controller";
import type {
  ReportFilters,
  ReportPeriodKey,
  ReportStatusKey,
} from "@/types/reports";

type IndicatorsFilterBarProps = {
  filters: ReportFilters;
  regions: string[];
  onPeriodChange: (period: ReportPeriodKey | null) => void;
  onRegionChange: (region: string | null) => void;
  onStatusChange: (status: ReportStatusKey | null) => void;
  onClearAll: () => void;
};

type OpenFilterMenu = "period" | "region" | "status" | null;

const menuPanelClasses = `
  absolute
  left-0
  top-[calc(100%+6px)]
  z-30
  min-w-[220px]
  rounded-[12px]
  border
  border-[#E9E0D4]
  bg-white
  p-1.5
  shadow-md
`;

function getOptionClasses(selected: boolean): string {
  return clsx(
    `
      flex
      w-full
      items-center
      justify-between
      rounded-[8px]
      px-3
      py-2
      text-left
      text-[12px]
      transition-colors
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-[#C94F32]
    `,
    selected
      ? "bg-[#F4EFE6] font-semibold text-[#584A57]"
      : "text-[#171717] hover:bg-[#FBF8F2]",
  );
}

export function IndicatorsFilterBar({
  filters,
  regions,
  onPeriodChange,
  onRegionChange,
  onStatusChange,
  onClearAll,
}: IndicatorsFilterBarProps) {
  const [openMenu, setOpenMenu] = useState<OpenFilterMenu>(null);
  const [regionInput, setRegionInput] = useState(filters.region ?? "");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const periodTriggerRef = useRef<HTMLButtonElement | null>(null);
  const regionTriggerRef = useRef<HTMLButtonElement | null>(null);
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);

  const periodMenuId = useId();
  const regionMenuId = useId();
  const statusMenuId = useId();

  useEffect(() => {
    if (!openMenu) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const triggerToFocus =
          openMenu === "period"
            ? periodTriggerRef.current
            : openMenu === "region"
              ? regionTriggerRef.current
              : statusTriggerRef.current;

        setOpenMenu(null);
        triggerToFocus?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const hasFilters = hasActiveReportFilters(filters);

  const periodLabel = filters.period
    ? `Período: ${getReportPeriodLabel(filters.period)}`
    : "Período";

  const regionLabel = filters.region ? `Região: ${filters.region}` : "Região";

  const statusLabel = filters.status
    ? `Status: ${getReportStatusLabel(filters.status)}`
    : "Status";

  function toggleMenu(menu: Exclude<OpenFilterMenu, null>) {
    if (menu === "region" && openMenu !== "region") {
      setRegionInput(filters.region ?? "");
    }
    setOpenMenu((current) => (current === menu ? null : menu));
  }

  function applyRegionInput() {
    const trimmed = regionInput.trim();
    onRegionChange(trimmed || null);
    setOpenMenu(null);
  }

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label="Filtros dos indicadores"
      className="
        flex
        flex-wrap
        items-center
        gap-2
      "
    >
      {/* Period filter */}
      <div className="relative">
        <FilterButton
          buttonRef={periodTriggerRef}
          label={periodLabel}
          active={Boolean(filters.period)}
          ariaLabel="Filtrar por período"
          ariaHasPopup="menu"
          ariaExpanded={openMenu === "period"}
          ariaControls={periodMenuId}
          onClick={() => toggleMenu("period")}
        />

        {openMenu === "period" ? (
          <div id={periodMenuId} role="menu" className={menuPanelClasses}>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={filters.period === null}
              onClick={() => {
                onPeriodChange(null);
                setOpenMenu(null);
              }}
              className={getOptionClasses(filters.period === null)}
            >
              Período atual (padrão)
            </button>

            {REPORT_PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={filters.period === option.value}
                onClick={() => {
                  onPeriodChange(option.value);
                  setOpenMenu(null);
                }}
                className={getOptionClasses(filters.period === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Region filter */}
      <div className="relative">
        <FilterButton
          buttonRef={regionTriggerRef}
          label={regionLabel}
          active={Boolean(filters.region)}
          ariaLabel="Filtrar por região"
          ariaHasPopup="dialog"
          ariaExpanded={openMenu === "region"}
          ariaControls={regionMenuId}
          onClick={() => toggleMenu("region")}
        />

        {openMenu === "region" ? (
          <div
            id={regionMenuId}
            role="dialog"
            aria-label="Selecionar região"
            className={`${menuPanelClasses} w-[260px] p-2.5`}
          >
            <form
              onSubmit={(event) => {
                event.preventDefault();
                applyRegionInput();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={regionInput}
                onChange={(event) => setRegionInput(event.target.value)}
                maxLength={100}
                placeholder="Digite o bairro ou região"
                aria-label="Bairro ou região"
                className="
                  h-9
                  min-w-0
                  flex-1
                  rounded-[8px]
                  border
                  border-[#E9E0D4]
                  bg-white
                  px-2.5
                  text-[12px]
                  text-[#171717]
                  outline-none
                  placeholder:text-[#716B67]
                  focus:border-[#C94F32]
                  focus:ring-1
                  focus:ring-[#C94F32]
                "
              />
              <button
                type="submit"
                className="
                  h-9
                  shrink-0
                  rounded-[8px]
                  bg-[#C94F32]
                  px-3
                  text-[12px]
                  font-semibold
                  text-white
                  transition-colors
                  hover:bg-[#B9472E]
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#C94F32]
                "
              >
                Aplicar
              </button>
            </form>

            <div className="mt-2 max-h-[200px] overflow-y-auto border-t border-[#E9E0D4] pt-1.5">
              <button
                type="button"
                onClick={() => {
                  onRegionChange(null);
                  setRegionInput("");
                  setOpenMenu(null);
                }}
                className={getOptionClasses(filters.region === null)}
              >
                Todas as regiões
              </button>

              {regions.map((regionItem) => (
                <button
                  key={regionItem}
                  type="button"
                  onClick={() => {
                    onRegionChange(regionItem);
                    setRegionInput(regionItem);
                    setOpenMenu(null);
                  }}
                  className={getOptionClasses(filters.region === regionItem)}
                >
                  {regionItem}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Status filter */}
      <div className="relative">
        <FilterButton
          buttonRef={statusTriggerRef}
          label={statusLabel}
          active={Boolean(filters.status)}
          ariaLabel="Filtrar por status"
          ariaHasPopup="menu"
          ariaExpanded={openMenu === "status"}
          ariaControls={statusMenuId}
          onClick={() => toggleMenu("status")}
        />

        {openMenu === "status" ? (
          <div id={statusMenuId} role="menu" className={menuPanelClasses}>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={filters.status === null}
              onClick={() => {
                onStatusChange(null);
                setOpenMenu(null);
              }}
              className={getOptionClasses(filters.status === null)}
            >
              Todos os status
            </button>

            {REPORT_STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={filters.status === option.value}
                onClick={() => {
                  onStatusChange(option.value);
                  setOpenMenu(null);
                }}
                className={getOptionClasses(filters.status === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {hasFilters ? (
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setRegionInput("");
            onClearAll();
          }}
          className="
            h-10
            rounded-[12px]
            px-3
            text-[12px]
            font-semibold
            text-[#716B67]
            transition-colors
            hover:bg-[#F4EFE6]
            hover:text-[#171717]
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[#C94F32]
          "
        >
          Limpar filtros
        </button>
      ) : null}
    </div>
  );
}
