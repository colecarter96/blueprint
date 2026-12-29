import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import WaitlistForm from "./WaitlistForm";
import WaveField from "./WaveField";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const TITLE = "Blueprint · Stop scrolling for inspiration";
const DESCRIPTION =
  "Hand-picked TikToks, Reels and Shorts, sorted by why they work. Join the waitlist for early access.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function WaitlistPage() {
  return (
    <div
      className={`${geist.variable} ${geistMono.variable} ${serif.variable} fixed inset-0 overflow-hidden bg-[#070707] text-white antialiased selection:bg-white/25`}
      style={{ fontFamily: "var(--font-geist), system-ui, sans-serif" }}
    >
      <WaveField className="absolute inset-0" />
      {/* Darken the middle so the text stays readable over the dots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_45%_at_50%_50%,rgba(7,7,7,0.9),rgba(7,7,7,0.4)_65%,rgba(7,7,7,0.1))]"
      />

      <div className="relative flex h-full flex-col px-4 sm:px-6">
        <header className="mx-auto flex w-full max-w-6xl items-center py-5 sm:py-6">
          <span className="flex items-center gap-2.5">
            <img src="/blueprintB.svg" alt="" className="h-6 w-auto" />
            <span className="text-[17px] font-semibold tracking-tight">Blueprint</span>
          </span>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center pb-10 text-center">
          <h1 className="max-w-4xl text-[38px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[68px]">
            Stop scrolling for inspiration.{" "}
            <span className="font-serif font-normal italic text-white/55 sm:block">Start studying it.</span>
          </h1>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/55 sm:text-[17px]">
            Hand-picked TikToks, Reels and Shorts, sorted by why they work.
          </p>
          <div className="mt-9 w-full max-w-xl">
            <WaitlistForm align="center" />
          </div>
        </main>

        <footer className="mx-auto w-full max-w-6xl py-5 text-center text-[12px] text-white/35 sm:text-left">
          © {new Date().getFullYear()} Blueprint
        </footer>
      </div>
    </div>
  );
}
