import type { CSSProperties } from "react";

type Props = {
  src: string;
  className?: string;
  tone?: "accent" | "muted";
  alt?: "";
  "aria-hidden"?: boolean | "true" | "false";
};

// Use the original SVG unchanged in light mode and its alpha mask in dark mode.
// The image keeps the asset's intrinsic dimensions in both modes.
export function ThemedIcon({ src, className = "", tone }: Props) {
  return (
    <span
      className={`themed-icon ${className}`}
      data-tone={tone}
      aria-hidden="true"
      style={{ "--icon-url": `url("${src}")` } as CSSProperties}
    >
      <img src={src} alt="" />
    </span>
  );
}
