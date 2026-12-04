"use client";
import { Messages } from "@/components/app/messages";
import { useDemo } from "@/lib/demo/store";

export default function CrewMessages() {
  const { state } = useDemo();
  return (<><h1 className="mb-3 text-lg font-semibold">Crew chat</h1><Messages userId={state.crewUserId} compact /></>);
}
