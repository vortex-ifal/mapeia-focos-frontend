"use client";

import clsx from "clsx";
import { ClipboardList, Home, User } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import {
  CITIZEN_HOME_ROUTE,
  CITIZEN_OCCURRENCES_ROUTE,
  CITIZEN_PROFILE_ROUTE,
  getAuthSessionSnapshot,
  hasActiveCitizenSession,
  subscribeToAuthSession,
} from "@/controllers/auth.controller";

export type CitizenBottomNavTab = "home" | "occurrences" | "profile";

type CitizenBottomNavProps = {
  activeTab: CitizenBottomNavTab;
};

const NAV_ITEMS: Array<{
  id: CitizenBottomNavTab;
  label: string;
  href: string;
  icon: typeof Home;
}> = [
  {
    id: "home",
    label: "Início",
    href: CITIZEN_HOME_ROUTE,
    icon: Home,
  },
  {
    id: "occurrences",
    label: "Ocorrências",
    href: CITIZEN_OCCURRENCES_ROUTE,
    icon: ClipboardList,
  },
  {
    id: "profile",
    label: "Perfil",
    href: CITIZEN_PROFILE_ROUTE,
    icon: User,
  },
];

export function CitizenBottomNav({ activeTab }: CitizenBottomNavProps) {
  const sessionSnapshot = useSyncExternalStore(
    subscribeToAuthSession,
    getAuthSessionSnapshot,
    () => null,
  );

  const isCitizenAuthenticated =
    sessionSnapshot !== null && hasActiveCitizenSession();

  if (!isCitizenAuthenticated) {
    return null;
  }

  return (
    <div
      className="
        pointer-events-none
        fixed
        inset-x-0
        bottom-0
        z-40
        bg-gradient-to-t
        from-[#FBF8F2]
        via-[#FBF8F2]/95
        to-transparent
        pb-[max(14px,env(safe-area-inset-bottom))]
        pt-2
      "
    >
      <nav
        aria-label="Navegação do cidadão"
        className="
          pointer-events-auto
          mx-auto
          w-full
          px-[18px]
          md:max-w-[760px]
          md:px-8
          max-[360px]:px-4
        "
      >
        <div
          className="
            grid
            grid-cols-3
            gap-1
            rounded-[16px]
            border
            border-[#E9E0D4]
            bg-white
            p-[6px]
            shadow-[0_2px_12px_rgba(23,23,23,0.04)]
          "
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  `
                    flex
                    flex-col
                    items-center
                    justify-center
                    gap-1
                    rounded-[12px]
                    px-2
                    py-[8px]
                    no-underline
                    transition
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-[#C94F32]
                  `,
                  isActive
                    ? "bg-[#F3ECE4] text-[#C94F32]"
                    : "text-[#584A57] hover:bg-[#FAF6F0]",
                )}
              >
                <Icon
                  size={20}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  className={isActive ? "text-[#C94F32]" : "text-[#171717]"}
                />
                <span
                  className={clsx(
                    "text-[11px] leading-[14px]",
                    isActive ? "font-semibold" : "font-medium",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
