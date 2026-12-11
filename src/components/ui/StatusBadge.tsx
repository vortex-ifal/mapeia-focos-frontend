import clsx from "clsx";

type StatusBadgeProps = {
  label: string;
  className?: string;
};

export function StatusBadge({ label, className }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "mf-badge",
        className ?? "bg-mf-info-soft text-mf-info",
      )}
    >
      {label}
    </span>
  );
}
