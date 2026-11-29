import { ImageResponse } from "next/og";

/** iOS home-screen icon: same mark as app/icon.svg, rendered to PNG at build time. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#18181b",
      }}
    >
      <svg width="120" height="120" viewBox="0 0 32 32">
        <path
          d="M16 6.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7z"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="13.5" r="2.6" fill="#ffffff" />
      </svg>
    </div>,
    size,
  );
}
