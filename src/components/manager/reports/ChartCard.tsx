import type { ReactNode } from "react";
import clsx from "clsx";

type ChartCardProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  className?: string;
};

export function ChartCard({
  title,
  subtitle,
  children,
  className,
}: ChartCardProps) {
  return (
    <article
      className={clsx(
        `
          flex
          min-w-0
          flex-col
          rounded-[14px]
          border
          border-[#E9E0D4]
          bg-white
          p-4
        `,
        className,
      )}
    >
      <h2
        className="
          text-[16px]
          font-bold
          leading-[1.3]
          text-[#171717]
        "
      >
        {title}
      </h2>

      <p
        className="
          mt-2
          text-[12px]
          text-[#716B67]
        "
      >
        {subtitle}
      </p>

      <div className="mt-3 flex-1">{children}</div>
    </article>
  );
}
