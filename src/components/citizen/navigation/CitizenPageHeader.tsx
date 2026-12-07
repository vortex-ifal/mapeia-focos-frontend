"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type CitizenPageHeaderProps = {
  title: string;
  backHref?: string;
  backAriaLabel?: string;
  onBack?: () => void;
};

export function CitizenPageHeader({
  title,
  backHref,
  backAriaLabel = "Voltar",
  onBack,
}: CitizenPageHeaderProps) {
  const router = useRouter();

  function handleBack() {
    if (onBack) {
      onBack();
      return;
    }

    if (backHref) {
      router.push(backHref);
      return;
    }

    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/inicio");
  }

  return (
    <header className="flex h-[52px] items-center gap-[10px]">
      <button
        type="button"
        onClick={handleBack}
        aria-label={backAriaLabel}
        className="
          flex
          h-11
          w-11
          shrink-0
          items-center
          justify-center
          rounded-[12px]
          border
          border-[#E9E0D4]
          bg-white
          text-[#171717]
          transition
          hover:bg-[#FDFCFA]
          active:scale-[0.98]
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#C94F32]
          focus-visible:ring-offset-2
          focus-visible:ring-offset-[#FBF8F2]
        "
      >
        <ArrowLeft size={20} aria-hidden="true" />
      </button>

      <h1 className="text-[18px] font-bold leading-[23px] text-[#171717]">
        {title}
      </h1>
    </header>
  );
}
