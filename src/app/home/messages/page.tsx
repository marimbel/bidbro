"use client";
import { PageHeader } from "@/components/ui/primitives";
import { Messages } from "@/components/app/messages";
import { U } from "@/lib/demo/dataset";

export default function HomeMessages() {
  return (<><PageHeader title="Messages" description="Your conversation with Oak & Anchor. Their internal team channels are private to them." /><Messages userId={U.dana.id} /></>);
}
