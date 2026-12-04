import type { ReactNode } from "react";
import { AccountGate } from "@/components/site/account-gate";

// Contractor app is gated until real accounts launch (Supabase). Its pages remain in the codebase for Phase 2b wiring.
export default function ProLayout({ children }: { children: ReactNode }) {
  void children;
  return <AccountGate app="BidBro Pro" />;
}
