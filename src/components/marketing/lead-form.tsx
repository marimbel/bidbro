"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { IS_STATIC } from "@/lib/asset";
import { MarketingLeadSchema, type MarketingLead } from "@/lib/marketing";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";

export function LeadForm({ kind, cta }: { kind: MarketingLead["kind"]; cta: string }) {
  const [sent, setSent] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<MarketingLead>({
    resolver: zodResolver(MarketingLeadSchema), defaultValues: { kind, audience: "contractor" },
  });
  async function onSubmit(v: MarketingLead) {
    if (IS_STATIC) { setSent("Thanks — we'll be in touch. (Static demo: submissions are validated in your browser but not sent.)"); return; }
    const res = await fetch("/api/marketing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
    setSent(res.ok ? "Thanks — we'll be in touch. (Demo: submissions are validated but not stored.)" : "Something went wrong. Please try again.");
  }
  if (sent) return <p role="status" className="rounded-bb bg-success-soft px-3 py-2 text-sm text-success">{sent}</p>;
  const id = (f: string) => `${kind}-${f}`;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3" noValidate>
      <input type="hidden" {...register("kind")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1"><Label htmlFor={id("name")}>Name</Label><Input id={id("name")} autoComplete="name" {...register("name")} aria-invalid={!!errors.name} />
          {errors.name && <span className="text-xs text-danger">{errors.name.message}</span>}</div>
        <div className="grid gap-1"><Label htmlFor={id("email")}>Email</Label><Input id={id("email")} type="email" autoComplete="email" {...register("email")} aria-invalid={!!errors.email} />
          {errors.email && <span className="text-xs text-danger">{errors.email.message}</span>}</div>
      </div>
      {kind !== "contact" && (
        <div className="grid gap-1"><Label htmlFor={id("aud")}>I am a…</Label>
          <Select id={id("aud")} {...register("audience")}><option value="contractor">Contractor / builder</option><option value="homeowner">Homeowner</option><option value="partner">Partner or investor</option></Select></div>
      )}
      {kind !== "waitlist" && <div className="grid gap-1"><Label htmlFor={id("msg")}>{kind === "demo" ? "Company & crew size" : "Message"}</Label><Textarea id={id("msg")} {...register("message")} /></div>}
      <Button type="submit" disabled={isSubmitting} className="justify-self-start">{cta}</Button>
    </form>
  );
}
