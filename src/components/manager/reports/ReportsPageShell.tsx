import type { ReactNode } from "react";

import { DesktopNavigationRail } from "@/components/manager/navigation/DesktopNavigationRail";
import { ManagerHomeShortcut } from "@/components/manager/navigation/ManagerHomeShortcut";

type ReportsPageShellProps = {
  title: string;
  sectionLabel: string;
  children: ReactNode;
};

export function ReportsPageShell({
  title,
  sectionLabel,
  children,
}: ReportsPageShellProps) {
  return (
    <main
      className="
        min-h-dvh
        overflow-x-hidden
        bg-[#FBF8F2]
        text-[#171717]
      "
    >
      <div
        className="
          mx-auto
          min-h-dvh
          w-full
          max-w-[1440px]
          px-5
          pb-5
          pt-[30px]
        "
      >
        <header
          className="
            flex
            min-h-14
            items-start
            gap-4
            lg:grid
            lg:grid-cols-[64px_minmax(0,1fr)]
            lg:gap-3
          "
        >
          <ManagerHomeShortcut className="ml-1" />

          <h1
            className="
              pt-2
              text-[24px]
              font-extrabold
              leading-[1.2]
              tracking-[-0.6px]
              text-[#171717]
              sm:text-[30px]
            "
          >
            {title}
          </h1>
        </header>

        <div
          className="
            mt-6
            grid
            min-w-0
            grid-cols-1
            gap-4
            lg:grid-cols-[64px_minmax(0,1fr)]
            lg:gap-3
          "
        >
          <DesktopNavigationRail />

          <section
            aria-label={sectionLabel}
            className="
              flex
              w-full
              min-w-0
              flex-col
              rounded-[18px]
              border
              border-[#E9E0D4]
              bg-white
              p-3
              lg:min-h-[560px]
              lg:h-[calc(100dvh-132px)]
              lg:max-h-[768px]
              lg:overflow-y-auto
            "
          >
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
