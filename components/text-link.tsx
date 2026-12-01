import Link from "next/link";
import type { ReactNode } from "react";

// The site's plain text link: underlined, rose on hover, with a 44px touch target.
const look =
  "inline-flex min-h-11 items-center font-body text-lg leading-none text-ink underline decoration-2 underline-offset-8 transition-colors duration-300 hover:text-rose";

export function TextLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className ? `${className} ${look}` : look}>
      {children}
    </Link>
  );
}
