import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function base(props: P) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function IconCheck(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

export function IconBolt(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />
    </svg>
  );
}

export function IconCalendar(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 10h17M8 2.5V6M16 2.5V6" />
    </svg>
  );
}

export function IconClock(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconInstagram(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconFacebook(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M15.5 3.5H13.2a4.2 4.2 0 0 0-4.2 4.2v2.6H6.2V14H9v7h3.6v-7h2.7l.5-3.7h-3.2V7.9a1.1 1.1 0 0 1 1.1-1.1h1.8V3.5Z" />
    </svg>
  );
}

export function IconMapPin(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}

export function IconPhone(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M5 4h4l1.5 4L8 10a12 12 0 0 0 6 6l2-2.5 4 1.5v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4Z" />
    </svg>
  );
}

export function IconMail(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </svg>
  );
}

export function IconShield(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.8 4.5 5.6v6c0 4.6 3.2 8 7.5 9.6 4.3-1.6 7.5-5 7.5-9.6v-6L12 2.8Z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </svg>
  );
}

export function IconTicket(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 8.5A2.5 2.5 0 0 0 6 11v2a2.5 2.5 0 0 0-2.5 2.5v2h17v-2A2.5 2.5 0 0 0 18 13v-2a2.5 2.5 0 0 0 2.5-2.5v-2h-17v2Z" />
      <path d="M13.5 6.5v11" />
    </svg>
  );
}

export function IconPackage(props: P) {
  return (
    <svg {...base(props)}>
      <path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </svg>
  );
}

export function IconCart(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 4.5h2l2 11h10.5l2-7.5H7" />
      <circle cx="9.5" cy="19.5" r="1.4" />
      <circle cx="17" cy="19.5" r="1.4" />
    </svg>
  );
}

export function IconStar(props: P) {
  return (
    <svg {...base({ ...props, fill: "currentColor", stroke: "none" })}>
      <path d="M12 2.5l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.6 7 14.7l-5-4.9 6.9-1L12 2.5Z" />
    </svg>
  );
}

export function IconWhatsApp(props: P) {
  return (
    <svg {...base({ ...props, fill: "currentColor", stroke: "none" })}>
      <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .78.8-2.93-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.55-6.14c-.25-.12-1.47-.72-1.7-.8-.23-.09-.4-.13-.56.12-.17.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.4.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

export function IconUsers(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5" />
      <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.6c1.6.7 2.7 2.2 3 4.9" />
    </svg>
  );
}

export function IconUser(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8.5" r="3.4" />
      <path d="M4.5 20c.6-3.7 3.4-5.8 7.5-5.8s6.9 2.1 7.5 5.8" />
    </svg>
  );
}

export function IconMedal(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="9.5" r="5" />
      <path d="m9 13.5-1.5 7 4.5-2.6 4.5 2.6-1.5-7" />
    </svg>
  );
}

export function IconMessage(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M4 5.5h16v11H9.5L4 20v-14.5Z" />
    </svg>
  );
}

export function IconTrophy(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4.5a3 3 0 0 0 3 3M17 6h2.5a3 3 0 0 1-3 3M12 14v4M8.5 21h7" />
    </svg>
  );
}

export function IconBag(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M5 8h14l-1 12H6L5 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

export function IconMegaphone(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M3 11v2.5h2.5L12 17V7l-6.5 3.5H3Z" />
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7.5a6.5 6.5 0 0 1 0 9" />
    </svg>
  );
}

export function IconRupee(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M6 4h12M6 8h12M16 4c-4 0-7 2-7 5.5S12 14 16 14l-6 6" />
    </svg>
  );
}

export function IconAlert(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5 2.5 20h19L12 3.5Z" />
      <path d="M12 9.5v4.5M12 16.8v.2" />
    </svg>
  );
}

export function IconCash(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M6 9.5v.01M18 14.5v.01" />
    </svg>
  );
}

export function IconTimer(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9v4.5l3 1.8M9.5 2.5h5" />
    </svg>
  );
}

export function IconReceipt(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M6 3.5h12V21l-2.2-1.6L13.6 21l-1.6-1.6L10.4 21l-2.2-1.6L6 21V3.5Z" />
      <path d="M9 8h6M9 11.5h6" />
    </svg>
  );
}

export function IconCreditCard(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M2.5 9.5h19M6 14h4" />
    </svg>
  );
}

export function IconArrowDown(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v16m0 0 6-6m-6 6-6-6" />
    </svg>
  );
}

export function IconCompass(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </svg>
  );
}

export function IconCamera(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4V8Z" />
      <circle cx="12" cy="13.5" r="3.2" />
    </svg>
  );
}

export function IconDoor(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M5 3.5h14V21H9.5M5 21h4.5M9.5 21V3.5" />
      <path d="M14 12h.01" />
    </svg>
  );
}

export function IconGrid(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  );
}

export function IconPlay(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M7 4.5 19 12 7 19.5v-15Z" />
    </svg>
  );
}

export function IconClipboard(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="4.5" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5M9 9.5h6M9 13h6M9 16.5h4" />
    </svg>
  );
}

export function IconLeaf(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M5 19c0-8 5-13.5 14-14.5 0 9-5 14.5-14 14.5Z" />
      <path d="M5 19c2.5-4.5 6-8 10-10" />
    </svg>
  );
}
export function IconHeart(props: P) {
  return (
    <svg {...base({ ...props, fill: "currentColor", stroke: "none" })}>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3.5 3.3-3.5 5.68 0 0-2-2-3.5-3.42C8.57 8.3 6.69 11.5 6.69 11.5c0 0-1.13-1.1-1-2.19.37-3.07 3-3.84 3-3.84a2.88 2.88 0 0 1 4 0c0 0 2.5 0.77 3 3.52C17 12.88 19 14 19 14Z" />
    </svg>
  );
}
