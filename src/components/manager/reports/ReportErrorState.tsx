import { Button } from "@/components/ui/Button";

type ReportErrorStateProps = {
  message: string;
  detail?: string | null;
  retrying?: boolean;
  onRetry: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
};

export function ReportErrorState({
  message,
  detail,
  retrying = false,
  onRetry,
  secondaryActionLabel,
  onSecondaryAction,
}: ReportErrorStateProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <div
        role="alert"
        className="
          mf-banner
          w-full
          border-mf-danger/30
          bg-mf-danger-soft
          py-4
        "
      >
        <p
          className="
            text-mf-caption
            text-mf-danger
          "
        >
          {message}
        </p>

        {detail ? (
          <p
            className="
              mt-1
              text-mf-caption
              text-mf-danger
            "
          >
            {detail}
          </p>
        ) : null}
      </div>

      <div className="flex w-full flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          loading={retrying}
          onClick={onRetry}
          className="
            h-10
            w-full
            text-mf-caption
            sm:w-[200px]
          "
        >
          Tentar novamente
        </Button>

        {secondaryActionLabel && onSecondaryAction ? (
          <Button
            variant="secondary"
            disabled={retrying}
            onClick={onSecondaryAction}
            className="
              h-10
              w-full
              text-mf-caption
              sm:w-[170px]
            "
          >
            {secondaryActionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
