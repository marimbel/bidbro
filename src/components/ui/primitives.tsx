// shadcn/ui-style primitives styled with BidBro tokens. Small, composable, accessible.
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-bb text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover",
        secondary: "bg-surface text-ink border border-line hover:bg-bg",
        ghost: "text-ink hover:bg-lightblue/60",
        subtle: "bg-lightblue text-primary hover:bg-lightblue/70",
        danger: "bg-danger text-white hover:opacity-90",
        gold: "bg-gold text-ink hover:brightness-95",
      },
      size: { sm: "h-8 px-3", md: "h-9 px-4", lg: "h-11 px-5 text-[15px]", xl: "h-14 px-6 text-base", icon: "h-9 w-9" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-bb border border-line bg-surface shadow-[var(--bb-shadow)]", className)} {...props} />;
}
export function CardHeader({ className, title, description, action, ...props }: Omit<React.ComponentProps<"div">, "title"> & { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-line px-4 py-3", className)} {...props}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function CardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-4", className)} {...props} />;
}

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", {
  variants: {
    tone: {
      neutral: "bg-bg text-muted border border-line",
      info: "bg-info-soft text-info",
      success: "bg-success-soft text-success",
      warning: "bg-warning-soft text-warning",
      danger: "bg-danger-soft text-danger",
      brand: "bg-lightblue text-primary",
      gold: "bg-gold/25 text-gold-ink",
    },
  },
  defaultVariants: { tone: "neutral" },
});
export type Tone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;
export function Badge({ className, tone, dot, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { dot?: boolean }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {props.children}
    </span>
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium text-ink", className)} {...props} />;
}
const field = "w-full rounded-bb border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/80 focus-visible:border-secondary";
export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-9", className)} {...props} />;
}
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-20 py-2", className)} {...props} />;
}
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(field, "h-9 pr-8", className)} {...props} />;
}

export function Avatar({ initials, className, tone = "brand" }: { initials: string; className?: string; tone?: "brand" | "gold" | "muted" }) {
  const tones = { brand: "bg-lightblue text-primary", gold: "bg-gold/30 text-gold-ink", muted: "bg-bg text-muted border border-line" };
  return <span aria-hidden className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", tones[tone], className)}>{initials}</span>;
}

export function Progress({ value, className, tone = "primary", label }: { value: number; className?: string; tone?: "primary" | "success" | "warning" | "danger"; label?: string }) {
  const colors = { primary: "bg-secondary", success: "bg-success", warning: "bg-gold", danger: "bg-danger" };
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-2 w-full overflow-hidden rounded-full bg-lightblue", className)}>
      <div className={cn("h-full rounded-full", colors[tone])} style={{ width: `${v}%` }} />
    </div>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DemoNotice({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("inline-flex items-center gap-1.5 rounded-full border border-dashed border-gold bg-gold/10 px-2.5 py-0.5 text-[11px] font-medium text-gold-ink", className)}>
      {children ?? "Fictional demo data"}
    </p>
  );
}
