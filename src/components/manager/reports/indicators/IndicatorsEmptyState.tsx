import { Search } from "lucide-react";

export function IndicatorsEmptyState() {
  return (
    <div
      role="status"
      className="
        flex
        min-h-[134px]
        flex-col
        items-center
        justify-center
        rounded-[12px]
        border
        border-[#E9E0D4]
        bg-white
        px-6
        py-10
        text-center
      "
    >
      <Search
        size={18}
        strokeWidth={2}
        aria-hidden="true"
        className="text-[#171717]"
      />

      <p
        className="
          mt-2
          text-[14px]
          font-bold
          text-[#171717]
        "
      >
        Sem dados para este contexto
      </p>

      <p
        className="
          mt-1
          text-[12px]
          text-[#716B67]
        "
      >
        Ajuste período, região ou status.
      </p>
    </div>
  );
}
