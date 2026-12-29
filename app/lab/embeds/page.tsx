import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EmbedLab from "./EmbedLab";
import { SAMPLES } from "./samples";

export const metadata: Metadata = { title: "Embed lab", robots: { index: false, follow: false } };

// Internal test page: available in development, or in production only with ENABLE_LAB=true.
export default function EmbedLabPage() {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_LAB !== "true") notFound();
  return <EmbedLab samples={SAMPLES} />;
}
