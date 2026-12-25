"use client";

import { useEffect } from "react";

export function MaterialSymbolsLink() {
  // Load Material Symbols font reliably - inject the stylesheet on mount
  useEffect(() => {
    const href = "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap";
    // Check if already loaded
    if (document.querySelector(`link[href*="Material+Symbols"]`)) return;

    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap";
    link.rel = "stylesheet";
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);

    return () => {
      const existing = document.querySelector(`link[href*="Material+Symbols"]`);
      if (existing) existing.remove();
    };
  }, []);

  return null;
}