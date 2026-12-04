"use client";
import { PageHeader } from "@/components/ui/primitives";
import { Messages } from "@/components/app/messages";
import { U } from "@/lib/demo/dataset";

export default function ProMessages() {
  return (
    <>
      <PageHeader title="Messages" description="Organization, project and crew channels are internal. Customer conversations are kept separate and only include project participants." />
      <Messages userId={U.priya.id} />
    </>
  );
}
