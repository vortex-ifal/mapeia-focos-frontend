import { Button } from "@/components/ui/Button";

type ReportErrorStateProps = {
  message: string;
  detail?: string | null;
  retrying?: boolean;
  onRetry: () => void;
};

export function ReportErrorState({
  message,
  detail,
  retrying = false,
  onRetry,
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
    </div>
  );
}
