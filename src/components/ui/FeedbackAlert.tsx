import type { ReactNode } from "react";
import clsx from "clsx";

type FeedbackAlertProps = {
  children: ReactNode;
  className?: string;
};

export function FeedbackAlert({ children, className }: FeedbackAlertProps) {
  return (
    <div
      className={clsx(
        `
          flex
          min-h-[78px]
          w-full
          items-center
          mf-banner
          bg-mf-info-soft
          border-mf-info-soft
        `,
        className,
      )}
    >
      <p
        className="
          text-mf-caption
          text-mf-info
        "
      >
        {children}
      </p>
    </div>
  );
}