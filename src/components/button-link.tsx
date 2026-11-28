import Link from "next/link";
import type { ReactNode } from "react";

export function ButtonLink({ href, children, variant = "primary", external = false, className = "", cateringInquiry = false }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "light" | "outline"; external?: boolean; className?: string; cateringInquiry?: boolean }) {
  const classes = `button button-${variant} ${className}`;
  if (external || href.startsWith("tel:") || href.startsWith("mailto:")) {
    return <a className={classes} href={href} data-catering-inquiry={cateringInquiry || undefined} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
  }
  return <Link className={classes} href={href}>{children}</Link>;
}
