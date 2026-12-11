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
          w-full
          rounded-[10px]
          bg-[#F8E3E0]
          px-[13px]
          py-4
        "
      >
        <p
          className="
            text-[12px]
            leading-[1.45]
            text-[#9D352D]
          "
        >
          {message}
        </p>

        {detail ? (
          <p
            className="
              mt-1
              text-[12px]
              leading-[1.45]
              text-[#9D352D]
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
            text-[12px]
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
              text-[12px]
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
