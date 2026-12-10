import { useId } from "react";
import { ChevronDown } from "lucide-react";

type ReportSelectOption = {
  value: string;
  label: string;
};

type ReportSelectFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  options: ReadonlyArray<ReportSelectOption>;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function ReportSelectField({
  label,
  value,
  placeholder,
  options,
  disabled = false,
  onChange,
}: ReportSelectFieldProps) {
  const selectId = useId();

  return (
    <div
      className="
        relative
        flex
        flex-col
        rounded-[12px]
        border
        border-[#E9E0D4]
        bg-white
        px-4
        py-2.5
        transition-colors
        focus-within:border-[#C94F32]
        focus-within:ring-2
        focus-within:ring-[#C94F32]/20
      "
    >
      <label
        htmlFor={selectId}
        className="
          text-[11px]
          font-medium
          leading-[1.3]
          text-[#716B67]
        "
      >
        {label}
      </label>

      <div className="relative mt-0.5 flex items-center">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="
            w-full
            cursor-pointer
            appearance-none
            bg-transparent
            pr-7
            text-[13px]
            font-medium
            text-[#171717]
            outline-none
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >
          <option value="">{placeholder}</option>

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            right-0
            text-[#584A57]
          "
        />
      </div>
    </div>
  );
}
