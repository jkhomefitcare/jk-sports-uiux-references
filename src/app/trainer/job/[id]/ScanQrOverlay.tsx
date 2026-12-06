"use client";

import { useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { cn } from "@/lib/utils";

export default function ScanQrOverlay({ onScan, onClose }: { onScan: (token: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [manual, setManual] = useState("");

  useEffect(() => {
    if (!videoRef.current) return;
    const scanner = new QrScanner(
      videoRef.current,
      (result) => {
        scanner.stop();
        scannerRef.current = null;
        onScan(result.data);
      },
      { highlightScanRegion: true, returnDetailedScanResult: true }
    );
    scannerRef.current = scanner;
    scanner
      .start()
      .then(() => setCamError(null))
      .catch(() => setCamError("Camera unavailable — enter the code manually."));
    return () => {
      scanner.destroy();
      scannerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-on-surface/70 backdrop-blur-sm sm:items-center">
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
          Scan the QR on the customer’s booking screen — the timer starts immediately.
        </p>
      </div>
    </div>
  );
}
