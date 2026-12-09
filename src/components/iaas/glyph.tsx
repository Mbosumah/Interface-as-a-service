import type { CSSProperties, ReactNode } from "react";

import { C } from "@/data/world";

export const PASTELS: { bg: string; fg: string }[] = [
  { bg: "#D6F0EC", fg: "#1F7A6E" },
  { bg: "#E7E0F8", fg: "#5E4B9B" },
  { bg: "#FBE3D6", fg: "#B25E36" },
  { bg: "#DCE9FA", fg: "#2F639F" },
  { bg: "#E2EEDA", fg: "#4C7A3F" },
  { bg: "#F8E0E7", fg: "#A4486A" },
  { bg: "#F3EAD3", fg: "#8A6A2A" },
];

const PASTEL_KEY: Record<string, number> = {
  "ag-sales": 3,
  "ag-dealdesk": 1,
  "ag-finance": 4,
  "ag-approvals": 5,
  "ag-people": 0,
  "ag-it": 2,
  "ag-security": 6,
  "ag-marketing": 5,
  "ag-brand": 2,
  "ag-legal": 6,
  "ag-pmo": 1,
  agent: 3,
  SR: 3,
  DC: 5,
  MW: 0,
  RM: 2,
  IT: 4,
  BR: 2,
  LR: 1,
  JE: 6,
  MC: 5,
  TB: 4,
  ML: 0,
};

export const DEPT_PASTEL: Record<string, number> = {
  Sales: 3,
  Marketing: 5,
  IT: 2,
  "People Ops": 0,
  "Project management": 1,
  Finance: 4,
};

export function pastelOf(key: string): { bg: string; fg: string } {
  if (PASTEL_KEY[key] !== undefined) return PASTELS[PASTEL_KEY[key]];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997;
  return PASTELS[hash % PASTELS.length];
}

const AG_ICON: Record<string, ReactNode> = {
  "ag-sales": (
    <g>
      <path d="M4 16l5-5 4 4 7-7" />
      <path d="M15 8h5v5" />
    </g>
  ),
  "ag-dealdesk": (
    <g>
      <path d="M3.5 12.5V4.5h8l9 9-8 8z" />
      <circle cx="8" cy="9" r="1.4" />
    </g>
  ),
  "ag-finance": (
    <g>
      <path d="M5 20V12M12 20V5M19 20v-9" />
    </g>
  ),
  "ag-approvals": (
    <g>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 12.3l2.4 2.4 4.6-4.9" />
    </g>
  ),
  "ag-people": (
    <g>
      <circle cx="9" cy="9" r="3" />
      <path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" />
      <path d="M16 6.3a3 3 0 010 5.6M17.5 14.6c1.4.7 2.3 2.1 2.7 4.4" />
    </g>
  ),
  "ag-it": (
    <g>
      <rect x="5" y="5" width="14" height="10" rx="1.6" />
      <path d="M3 19h18" />
    </g>
  ),
  "ag-security": (
    <g>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </g>
  ),
  "ag-marketing": (
    <g>
      <path d="M4 10v4h3l7 4V6l-7 4z" />
      <path d="M17.5 9.5a3.5 3.5 0 010 5" />
    </g>
  ),
  "ag-brand": (
    <g>
      <path d="M12 4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.8l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" />
    </g>
  ),
  "ag-legal": (
    <g>
      <path d="M12 4v16M8 20h8M5 8h14" />
      <path d="M5 8l-2.5 6h5zM19 8l-2.5 6h5z" />
    </g>
  ),
  "ag-pmo": (
    <g>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9 8v8M15 8v4" />
    </g>
  ),
};

const LOGO_SRC: Record<string, string> = {
  calendar: "/logos/calendar.svg",
  gmail: "/logos/gmail.svg",
  docs: "/logos/docs.svg",
  slack: "/logos/slack.svg",
  salesforce: "/logos/salesforce.svg",
  workday: "/logos/workday.svg",
  netsuite: "/logos/netsuite.png",
  docusign: "/logos/docusign.svg",
  okta: "/logos/okta.svg",
  servicenow: "/logos/servicenow.svg",
  jira: "/logos/jira.svg",
  hubspot: "/logos/hubspot.svg",
  linkedin: "/logos/linkedin.svg",
  asana: "/logos/asana.svg",
  google: "/logos/google.svg",
  microsoft: "/logos/microsoft.svg",
};

export function Glyph({ k, size, grey, initials }: { k: string; size: number; grey?: boolean; initials?: string }) {
  const inner = Math.round(size * 0.72);
  const tile: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: size,
    height: size,
    boxSizing: "border-box",
    flex: "none",
    borderRadius: Math.round(size * 0.28),
    background: "#fff",
    border: `1px solid ${C.hair}`,
    filter: grey ? "grayscale(1)" : "none",
    opacity: grey ? 0.5 : 1,
    overflow: "hidden",
  };
  if (k === "agent" || k.indexOf("ag-") === 0) {
    const icon = AG_ICON[k];
    const mark = Math.round(size * 0.56);
    const tone = pastelOf(k);
    return (
      <span style={{ ...tile, background: tone.bg, border: `1px solid ${tone.bg}` }}>
        <svg width={mark} height={mark} viewBox="0 0 24 24" fill="none" stroke={tone.fg} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {icon || (
            <g>
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
            </g>
          )}
        </svg>
      </span>
    );
  }
  if (k === "person") {
    const tone = pastelOf(initials || "person");
    return (
      <span
        style={{
          ...tile,
          borderRadius: "50%",
          background: tone.bg,
          color: tone.fg,
          fontSize: Math.max(9, Math.round(size * (initials && initials.length > 2 ? 0.26 : 0.34))),
          fontWeight: 600,
        }}
      >
        {initials || "•"}
      </span>
    );
  }
  const src = LOGO_SRC[k];
  return (
    <span style={tile}>
      {src ? (
        // Brand marks are static SVG/PNG files. next/image refuses SVG unless explicitly allowed.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={inner} height={inner} style={{ objectFit: "contain", width: inner, height: inner }} />
      ) : (
        <span style={{ fontSize: 11, fontWeight: 700, color: C.ink2 }}>{k.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}
