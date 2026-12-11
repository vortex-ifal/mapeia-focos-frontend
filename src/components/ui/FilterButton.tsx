import clsx from "clsx";

type FilterButtonProps = {
  label?: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export function FilterButton({
  label = "Filtro",
  active = false,
  disabled = false,
  onClick,
}: FilterButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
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