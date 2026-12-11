import { TriageMap } from "@/components/manager/triage/TriageMap";
import type {
  TerritorialContextResponse,
  TriageOccurrence,
} from "@/types/triage";

type TerritorialContextPanelProps = {
  occurrence: TriageOccurrence;
  context: TerritorialContextResponse | null;
  loading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
};

export function TerritorialContextPanel({
  occurrence,
  context,
  loading,
  errorMessage,
  onRetry,
}: TerritorialContextPanelProps) {
  return (
    <section
      aria-labelledby="territorial-context-title"
      className="
        h-full
        min-h-[620px]
        w-full
        min-w-0
        rounded-[16px]
        border
        border-mf-border
        bg-white
        p-[17px]
      "
    >
      <h2
        id="territorial-context-title"
        className="
          text-[18px]
          font-bold
          leading-[23px]
          text-mf-ink
        "
      >
        Contexto territorial
      </h2>

      <div className="mt-[10px]">
        <TriageMap
          occurrence={occurrence}
          context={context}
          variant="territorial"
          loading={loading}
          errorMessage={errorMessage}
        />
      </div>

      <div
        className="
          mt-[10px]
          flex
          items-start
          justify-between
          gap-3
        "
      >
        <p
          className="
            text-mf-caption
            leading-[17px]
            text-mf-muted
          "
        >
          Registros próximos ajudam na comparação sem expor dados pessoais.
        </p>

        {errorMessage ? (
          <button
            type="button"
            onClick={onRetry}
            className="
              shrink-0
              text-mf-caption
              font-bold
              text-mf-danger
              underline
              underline-offset-2
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-mf-primary
            "
          >
            Tentar novamente
          </button>
        ) : null}
      </div>
    </section>
  );
}