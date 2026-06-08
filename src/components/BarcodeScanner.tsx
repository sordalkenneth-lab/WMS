"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine, X } from "lucide-react";

/**
 * Camera-based barcode/QR scanner using the browser's native BarcodeDetector
 * API when available (Chrome/Edge/Android). Falls back to manual entry so the
 * flow always works. Calls onDetected with the decoded string.
 */
export default function BarcodeScanner({
  onDetected,
  label = "Skann strekkode",
}: {
  onDetected: (code: string) => void;
  label?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const [supported, setSupported] = useState(true);
  const [manual, setManual] = useState("");
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "BarcodeDetector" in window);
  }, []);

  useEffect(() => {
    if (!scanning) return;
    let raf = 0;
    let detector: any;
    let cancelled = false;

    async function start() {
      try {
        // @ts-expect-error - BarcodeDetector is not in the TS lib yet
        detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "code_128", "code_39", "qr_code", "upc_a"],
        });
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              onDetected(codes[0].rawValue);
              stop();
              return;
            }
          } catch {
            /* ignore per-frame errors */
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setSupported(false);
        setScanning(false);
      }
    }

    function stop() {
      cancelled = true;
      cancelAnimationFrame(raf);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setScanning(false);
    }

    start();
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <div className="space-y-2">
      {scanning ? (
        <div className="relative overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="h-56 w-full object-cover" muted playsInline />
          <button
            type="button"
            onClick={() => setScanning(false)}
            className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
        </div>
      ) : (
        supported && (
          <button type="button" className="btn-ghost w-full" onClick={() => setScanning(true)}>
            <ScanLine className="h-4 w-4" /> {label} (kamera)
          </button>
        )
      )}

      <div className="flex gap-2">
        <input
          className="input"
          placeholder="…eller skriv strekkode manuelt"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && manual.trim()) {
              onDetected(manual.trim());
              setManual("");
            }
          }}
        />
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            if (manual.trim()) {
              onDetected(manual.trim());
              setManual("");
            }
          }}
        >
          OK
        </button>
      </div>
    </div>
  );
}
