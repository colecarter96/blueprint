"use client";

import React from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onUpgrade: () => Promise<void> | void;
};

export default function UpgradeModal({ open, onClose, onUpgrade }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#1a1a1a] text-white w-full max-w-md mx-4 rounded-lg p-6 shadow-lg">
        <h2 className="text-2xl font-bold mb-2">Upgrade to Pro</h2>
        <p className="text-gray-300 mb-4">Unlimited saved videos. Cancel anytime.</p>
        <div className="bg-[#222] rounded-lg p-4 mb-4">
          <div className="text-3xl font-extrabold">$7.99<span className="text-lg font-medium text-gray-300">/mo</span></div>
        </div>
        <ul className="list-disc pl-5 space-y-1 text-gray-300 mb-6">
          <li>Save unlimited videos</li>
          <li>Future Pro features included</li>
        </ul>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-3 py-2 rounded border border-white text-white hover:bg-white hover:text-black transition">Not now</button>
          <button onClick={() => void onUpgrade()} className="px-4 py-2 rounded bg-white text-black font-bold hover:opacity-90 transition">Upgrade</button>
        </div>
      </div>
    </div>
  );
}

