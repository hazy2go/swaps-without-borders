import { ImageResponse } from "next/og";

export const alt = "Swaps without Borders: every swap casts 0.1% for a cause you choose";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, background: "#dcead6", display: "flex", flexDirection: "column", color: "#15203f", fontFamily: "sans-serif" }}>
        <div style={{ height: 92, background: "#15203f", display: "flex", alignItems: "center", padding: "0 64px", gap: 20 }}>
          <svg width="44" height="44" viewBox="0 0 32 32">
            <path d="M3 11V3h8M21 3h8v8M29 21v8h-8M11 29H3v-8" fill="none" stroke="#dcead6" strokeWidth="2.6" strokeLinecap="square" />
            <path d="M9.5 9.5l13 13M22.5 9.5l-13 13" stroke="#e0412f" strokeWidth="4" strokeLinecap="round" />
          </svg>
          <div style={{ color: "#dcead6", fontSize: 32, fontWeight: 800, letterSpacing: 1 }}>SWAPS WITHOUT BORDERS</div>
        </div>
        <div style={{ display: "flex", flex: 1, padding: "56px 64px", gap: 48, alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1.02, letterSpacing: -1, display: "flex", flexWrap: "wrap" }}>
              Every swap casts&nbsp;<span style={{ color: "#cf3324" }}>0.1%</span>&nbsp;for a cause you choose.
            </div>
            <div style={{ fontSize: 28, marginTop: 28, color: "#3b4766" }}>Any token, any network, stocks included. Swappers vote where it goes.</div>
          </div>
          <div style={{ width: 230, height: 230, border: "8px solid #15203f", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8faf6" }}>
            <svg width="170" height="170" viewBox="0 0 24 24">
              <path d="M4.5 4.5l15 15M19.5 4.5l-15 15" stroke="#cf3324" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        <div style={{ height: 14, display: "flex", borderTop: "4px dashed #15203f" }} />
      </div>
    ),
    size,
  );
}
