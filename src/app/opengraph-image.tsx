import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} — Comprendre. Simuler. Programmer.`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const NAVY = "#1C2B4A";
const ORANGE = "#FF6B1A";
const IVORY = "#F8F4EA";
const MUTED = "#5B6478";

const CHIPS = ["Simulations interactives", "Explications en français", "Gratuit"];

/** Carte de partage (Open Graph / Twitter) générée au build — 1200×630. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: IVORY,
          color: NAVY,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 84,
              height: 84,
              borderRadius: 22,
              backgroundColor: ORANGE,
              color: "#ffffff",
              fontSize: 48,
            }}
          >
            A
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 54, letterSpacing: -1 }}>{SITE_NAME}</div>
            <div style={{ fontSize: 26, color: MUTED }}>
              Comprendre. Simuler. Programmer.
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            maxWidth: 1000,
          }}
        >
          <div style={{ display: "flex", fontSize: 80, lineHeight: 1.05 }}>
            Visualisez les algorithmes,
          </div>
          <div style={{ display: "flex", fontSize: 80, lineHeight: 1.05, color: ORANGE }}>
            étape par étape
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 34,
              color: MUTED,
              marginTop: 12,
            }}
          >
            Structures de données · Pseudocode · C, Python, Java, TypeScript,
            JavaScript
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {CHIPS.map((c) => (
            <div
              key={c}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 24px",
                borderRadius: 999,
                borderWidth: 2,
                borderColor: "#E4DCC8",
                backgroundColor: "#FFFFFF",
                fontSize: 26,
                color: NAVY,
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
