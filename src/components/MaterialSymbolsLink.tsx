"use client";

export function MaterialSymbolsLink() {
  return (
    <link
      href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
      rel="stylesheet"
      media="print"
      onLoad={() => {
        const link = document.querySelector('link[href*="Material+Symbols"]') as HTMLLinkElement;
        if (link) link.media = "all";
      }}
    />
  );
}