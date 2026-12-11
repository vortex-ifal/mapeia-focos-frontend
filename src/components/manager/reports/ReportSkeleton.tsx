type ReportSkeletonProps = {
  label: string;
  caption?: string;
};

export function ReportSkeleton({ label, caption }: ReportSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="flex flex-1 flex-col">
      <span className="sr-only">{label}</span>

      <div
        aria-hidden="true"
        className="
          flex
          min-h-[290px]
          flex-1
          animate-pulse
          flex-col
          gap-[10px]
          rounded-[12px]
          border
          border-mf-border
          bg-white
          p-2
        "
      >
        <div className="h-[18px] w-full max-w-[150px] rounded-full bg-mf-subtle" />
        <div className="h-[22px] w-full max-w-[240px] rounded-[6px] bg-mf-subtle" />
        <div className="h-[22px] w-full max-w-[240px] rounded-[6px] bg-mf-subtle" />
        <div className="h-[22px] w-full max-w-[240px] rounded-[6px] bg-mf-subtle" />
      </div>

      {caption ? (
        <p
          aria-hidden="true"
          className="
            mt-2
            text-[12px]
            text-mf-muted
          "
        >
          {caption}
        </p>
      ) : null}
    </div>
  );
}
