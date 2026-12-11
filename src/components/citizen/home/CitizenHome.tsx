"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "react-toastify";

import { CitizenBottomNav } from "@/components/citizen/navigation/CitizenBottomNav";
import {
  AGENT_FIELD_DAY_ROUTE,
  CITIZEN_OCCURRENCES_ROUTE,
  getAuthSession,
  getAuthSessionSnapshot,
  hasActiveCitizenSession,
  MANAGER_HOME_ROUTE,
  subscribeToAuthSession,
} from "@/controllers/auth.controller";
import {
  getOccurrenceDraftSnapshot,
  hasSavedOccurrenceDraft,
  subscribeToOccurrenceDraft,
} from "@/controllers/citizen/occurrence.controller";

export function CitizenHome() {
  const router = useRouter();

  const sessionSnapshot = useSyncExternalStore(
    subscribeToAuthSession,
    getAuthSessionSnapshot,
    () => null,
  );

  const draftSnapshot = useSyncExternalStore(
    subscribeToOccurrenceDraft,
    getOccurrenceDraftSnapshot,
    () => null,
  );

  const isAuthenticatedCitizen =
    sessionSnapshot !== null && hasActiveCitizenSession();

  useEffect(() => {
    const session = getAuthSession();

    if (session?.role === "agent") {
      router.replace(AGENT_FIELD_DAY_ROUTE);
    } else if (session?.role === "manager") {
      router.replace(MANAGER_HOME_ROUTE);
    }
  }, [router]);

  function handleResumeDraft() {
    if (draftSnapshot !== null && hasSavedOccurrenceDraft()) {
      router.push("/nova-ocorrencia");
      return;
    }

    toast.info("Nenhum rascunho salvo no momento.");
  }

  return (
    <main className="min-h-dvh bg-mf-canvas text-mf-ink">
      <div
        className={clsx(
          `
            mx-auto
            flex
            min-h-dvh
            w-full
            flex-col
            px-[18px]
            pt-[18px]
            md:max-w-[760px]
            md:px-8
            max-[360px]:px-4
          `,
          isAuthenticatedCitizen ? "pb-[104px]" : "pb-[22px]",
        )}
      >
        <header className="flex items-center justify-between gap-4">
          <Image
            src="/brand/logo-horizontal.svg"
            alt="Mapeia Focos"
            width={128}
            height={30}
            className="h-auto w-[128px]"
            priority
          />
        </header>

        <section className="mt-[22px]">
          <h1
            className="
              text-[30px]
              font-extrabold
              leading-[1.31]
              tracking-[-0.6px]
              max-[360px]:text-[27px]
            "
          >
            Ajude a transformar uma observação
            <br />
            em ação no território.
          </h1>

          <p
            className="
              mt-[14px]
              max-w-[345px]
              text-[15px]
              leading-[1.45]
              text-[#746F6C]
            "
          >
            Registre possíveis focos com localização e evidências protegidas.
          </p>
        </section>

        <section className="mt-[15px] flex flex-col gap-[14px]">
          <Link
            href="/nova-ocorrencia"
            className="
              flex
              min-h-[53px]
              w-full
              items-center
              justify-center
              rounded-[14px]
              bg-mf-primary
              px-4
              text-center
              text-mf-body-sm
              font-bold
              text-white
              no-underline
              transition
              duration-150
              hover:bg-mf-primary-hover
              active:scale-[0.99]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
              focus-visible:ring-offset-2
              focus-visible:ring-offset-mf-canvas
            "
          >
            Registrar possível foco
          </Link>

          <Link
            href={
              isAuthenticatedCitizen
                ? CITIZEN_OCCURRENCES_ROUTE
                : "/acompanhar-referencia"
            }
            className="
              flex
              min-h-[53px]
              w-full
              items-center
              justify-center
              rounded-[14px]
              border
              border-[#E9DED5]
              bg-white
              px-4
              text-center
              text-mf-body-sm
              font-bold
              text-mf-ink
              no-underline
              transition
              duration-150
              hover:bg-[#FDFCFA]
              active:scale-[0.99]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
              focus-visible:ring-offset-2
              focus-visible:ring-offset-mf-canvas
            "
          >
            {isAuthenticatedCitizen
              ? "Minhas ocorrências"
              : "Acompanhar ocorrência"}
          </Link>

          <button
            type="button"
            onClick={handleResumeDraft}
            className="
              mt-px
              self-start
              border-0
              bg-transparent
              px-2
              py-0
              text-mf-body-sm
              font-semibold
              text-mf-primary
              underline
              decoration-mf-primary
              underline-offset-2
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
              focus-visible:ring-offset-2
              focus-visible:ring-offset-mf-canvas
            "
          >
            Retomar rascunho
          </button>
        </section>

        <aside
          className={clsx(
            `
              rounded-[13px]
              border
              border-[#E5DBE1]
              bg-mf-info-soft
              px-[13px]
              py-[20px]
              text-mf-caption
              leading-[1.45]
              text-[#4E4750]
            `,
            isAuthenticatedCitizen ? "mt-[18px]" : "mt-auto py-[25px]",
          )}
        >
          {isAuthenticatedCitizen
            ? "Você está usando sua conta. Seus dados pessoais não são exibidos para agentes nem para o público."
            : "Você pode participar sem identificar seu nome. As mídias não são públicas."}
        </aside>
      </div>

      {isAuthenticatedCitizen ? <CitizenBottomNav activeTab="home" /> : null}
    </main>
  );
}
