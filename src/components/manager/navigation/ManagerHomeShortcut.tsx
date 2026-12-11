import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";

type ManagerHomeShortcutProps = {
  className?: string;
};

export function ManagerHomeShortcut({ className }: ManagerHomeShortcutProps) {
  return (
    <Link
      href="/central-operacional"
      aria-label="Ir para a Central Operacional"
      className={clsx(
        `
          flex
          h-14
          w-14
          shrink-0
          items-center
          justify-center
          rounded-[14px]
          border
          border-mf-border
          bg-white
          p-2
          transition-colors
          hover:bg-mf-canvas
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-mf-primary
          focus-visible:ring-offset-2
          focus-visible:ring-offset-mf-canvas
        `,
        className,
      )}
    >
      <Image
        src="/brand/symbol.png"
        alt=""
        width={40}
        height={32}
        priority
        className="h-8 w-10 object-contain"
      />
    </Link>
  );
}