import type { Ref } from "react";
import clsx from "clsx";

type FilterButtonProps = {
  label?: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  ariaHasPopup?: "menu" | "dialog";
  ariaExpanded?: boolean;
  ariaControls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function FilterButton({
  label = "Filtro",
  active = false,
  disabled = false,
  onClick,
  ariaLabel,
  ariaHasPopup,
  ariaExpanded,
  ariaControls,
  buttonRef,
}: FilterButtonProps) {
  const isPopupTrigger = ariaExpanded !== undefined;

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={disabled}
      aria-pressed={isPopupTrigger ? undefined : active}
      aria-haspopup={
        ariaHasPopup ?? (isPopupTrigger ? "menu" : undefined)
      }
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-label={ariaLabel}
      onClick={onClick}
      className={clsx(
        `
          flex
          h-10
          w-fit
          shrink-0
          items-center
          justify-center
          rounded-mf-md
          border
          border-mf-border
          px-3
          text-mf-caption
          font-semibold
          transition-colors
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-mf-primary
          focus-visible:ring-offset-2
        `,
        active ? "bg-mf-subtle text-mf-info" : "bg-white text-mf-ink",
        disabled ? "cursor-default" : "hover:bg-mf-subtle",
      )}
    >
      {label}
    </button>
  );
}