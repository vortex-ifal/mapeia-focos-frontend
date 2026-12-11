import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

type ButtonVariant = "primary" | "secondary";

type ButtonProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  href?: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
};

export function Button({
  children,
  variant = "primary",
  href,
  disabled = false,
  loading = false,
  className,
  type = "button",
  onClick,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const classes = clsx(
    "mf-button text-center no-underline active:scale-[0.99]",
    variant === "primary" ? "mf-button-primary" : "mf-button-secondary",
    isDisabled && "cursor-not-allowed opacity-50",
    className,
  );

  if (href && !isDisabled) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  if (href && isDisabled) {
    return (
      <span
        aria-disabled="true"
        aria-busy={loading || undefined}
        className={classes}
      >
        {loading ? "Carregando..." : children}
      </span>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={onClick}
      className={classes}
    >
      {loading ? "Carregando..." : children}
    </button>
  );
}