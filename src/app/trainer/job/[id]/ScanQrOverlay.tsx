"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export default function ScanQrOverlay({ onScan, onClose }: { onScan: (token: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<{ stop: () => void; destroy: () => void } | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [manual, setManual] = useState("");

  useEffect(() => {
    if (!videoRef.current) return;
    let disposed = false;
    let scanner: { stop: () => void; destroy: () => void } | null = null;
    void import("qr-scanner").then(({ default: QrScanner }) => {
      if (disposed || !videoRef.current) return;
      scanner = new QrScanner(
        videoRef.current,
        (result) => {
          scanner?.stop();
          scannerRef.current = null;
          onScan(result.data);
        },
        { highlightScanRegion: true, returnDetailedScanResult: true }
      ) as unknown as { stop: () => void; destroy: () => void };
      scannerRef.current = scanner;
      (scanner as unknown as { start: () => Promise<void> }).start()
        .then(() => setCamError(null))
        .catch(() => setCamError("Camera unavailable — enter the code manually."));
    });
    return () => {
      disposed = true;
      if (scanner) (scanner as { destroy: () => void }).destroy();
      scannerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Esc closes the overlay; lock body scroll while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Scan customer QR" className="fixed inset-0 z-[90] flex items-end justify-center bg-on-surface/70 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-surface p-5 shadow-2xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Scan customer QR</h3>
          <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={onClose} aria-label="Close">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="relative overflow-hidden rounded-xl bg-inverse-surface">
          <video ref={videoRef} className="h-64 w-full object-cover" muted playsInline />
          {camError && (
            <div className="absolute inset-0 flex items-center justify-center p-4 text-center font-body-sm text-body-sm text-inverse-on-surface">
              {camError}
            </div>
          )}
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="manual-token">
            Or enter the visit code
          </label>
          <div className="flex gap-2">
            <input
              id="manual-token"
              className="flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              placeholder="Paste the QR code value"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
            <button
              className="rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45"
              disabled={manual.trim().length < 8}
              onClick={() => onScan(manual.trim())}
            >
              Start
            </button>
          </div>
        </div>

        <p className={cn("mt-3 text-center font-body-sm text-body-sm text-on-surface-variant")}>
          Ask the customer to open <strong>My Bookings</strong> (or their Dashboard) and show the Arrival QR — the timer starts immediately. No QR? Use their 4-digit OTP instead.
        </p>
      </div>
    </div>
  );
}
