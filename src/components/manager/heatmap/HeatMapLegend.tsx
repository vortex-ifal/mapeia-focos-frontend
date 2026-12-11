import { Flame, Layers3, LocateFixed } from "lucide-react";
import clsx from "clsx";

import { formatHeatmapTotal } from "@/controllers/manager/heatmap.controller";

export type HeatMapLayerMode = "heat" | "points" | "both";

type HeatMapLegendProps = {
  total: number;
  className?: string;
  onRecenter?: () => void;
  layerMode?: HeatMapLayerMode;
  onLayerModeChange?: (mode: HeatMapLayerMode) => void;
};

export function HeatMapLegend({
  total,
  className,
  onRecenter,
  layerMode = "both",
  onLayerModeChange,
}: HeatMapLegendProps) {
  return (
    <div
      aria-label="Legenda do mapa de calor de risco"
      className={clsx(
        `
          pointer-events-auto
          flex
          flex-col
          gap-2.5
          rounded-[14px]
          border
          border-mf-border
          bg-white/95
          p-3.5
          shadow-md
          backdrop-blur-sm
          sm:min-w-[250px]
        `,
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-mf-caption font-bold text-mf-ink">
          <Flame size={16} className="text-mf-primary" aria-hidden="true" />
          Densidade de Risco
        </span>

        <span
          className="
            rounded-full
            bg-mf-danger-soft
            px-2
            py-0.5
            text-mf-caption
            font-semibold
            text-mf-primary
          "
        >
          {formatHeatmapTotal(total)}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <div
          aria-hidden="true"
          className="
            h-2.5
            w-full
            rounded-full
            bg-gradient-to-r
            from-[#FACC15]
            via-[#F97316]
            to-[#991B1B]
          "
        />

        <div className="flex items-center justify-between text-mf-caption font-medium text-mf-muted">
          <span>Baixa densidade</span>
          <span>Alta densidade</span>
        </div>
      </div>

      {onLayerModeChange ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-mf-caption font-semibold text-mf-info">
            <span className="flex items-center gap-1">
              <Layers3 size={12} aria-hidden="true" />
              Camadas
            </span>
            <span className="text-mf-caption font-normal text-mf-muted">
              {layerMode === "heat"
                ? "Mancha térmica"
                : layerMode === "points"
                  ? "Pinos individuais"
                  : "Térmica e pinos"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-[8px] bg-mf-subtle p-0.5">
            <button
              type="button"
              onClick={() => onLayerModeChange("heat")}
              aria-pressed={layerMode === "heat"}
              className={clsx(
                "rounded-[6px] py-1 text-center text-mf-caption font-medium transition-colors",
                layerMode === "heat"
                  ? "bg-white font-bold text-mf-ink shadow-xs"
                  : "text-mf-muted hover:text-mf-ink",
              )}
            >
              Calor
            </button>
            <button
              type="button"
              onClick={() => onLayerModeChange("points")}
              aria-pressed={layerMode === "points"}
              className={clsx(
                "rounded-[6px] py-1 text-center text-mf-caption font-medium transition-colors",
                layerMode === "points"
                  ? "bg-white font-bold text-mf-ink shadow-xs"
                  : "text-mf-muted hover:text-mf-ink",
              )}
            >
              Pontos
            </button>
            <button
              type="button"
              onClick={() => onLayerModeChange("both")}
              aria-pressed={layerMode === "both"}
              className={clsx(
                "rounded-[6px] py-1 text-center text-mf-caption font-medium transition-colors",
                layerMode === "both"
                  ? "bg-white font-bold text-mf-ink shadow-xs"
                  : "text-mf-muted hover:text-mf-ink",
              )}
            >
              Ambos
            </button>
          </div>
        </div>
      ) : null}

      {onRecenter ? (
        <button
          type="button"
          onClick={onRecenter}
          className="
            mt-0.5
            flex
            w-full
            items-center
            justify-center
            gap-1.5
            rounded-[8px]
            border
            border-mf-border
            bg-mf-canvas
            px-2.5
            py-1.5
            text-mf-caption
            font-semibold
            text-mf-info
            transition-colors
            hover:bg-mf-subtle
            hover:text-mf-ink
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-mf-primary
          "
        >
          <LocateFixed
            size={13}
            className="text-mf-primary"
            aria-hidden="true"
          />
          Centralizar em Arapiraca
        </button>
      ) : null}
    </div>
  );
}
