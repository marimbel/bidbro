"use client";
// Detail view for projects created during the session (not prerendered on static hosting).
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProjectView } from "../[id]/project-view";

function View() {
  const id = useSearchParams().get("id") ?? "";
  return <ProjectView id={id} />;
}

export default function Page() {
  return <Suspense><View /></Suspense>;
}
