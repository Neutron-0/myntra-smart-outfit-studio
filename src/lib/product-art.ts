import type { Category, Occasion } from "./types";

/**
 * Generates a crisp, Myntra-studio style SVG data URI for any fashion product.
 * Guarantees zero broken images and accurate color/silhouette representation.
 */
export function buildProductArtworkSvg(params: {
  category: Category;
  occasion: Occasion;
  colorHex: string;
  brand: string;
  label: string;
}): string {
  const { category, occasion, colorHex, brand, label } = params;
  const bgMap: Record<Occasion, [string, string]> = {
    Casual: ["#FFF5F7", "#F7F7FA"],
    Ethnic: ["#FFF7ED", "#FDF2F8"],
    Party: ["#F5F3FF", "#FDF2F8"],
    Office: ["#F3F4F6", "#F8FAFC"],
  };
  const [bgStart, bgEnd] = bgMap[occasion];
  const safeBrand = escapeXml(brand.toUpperCase());
  const safeLabel = escapeXml(label);

  let silhouette = "";
  if (category === "Tops") {
    silhouette = `
      <path d="M128 74 L162 62 L198 62 L232 74 L264 114 L238 136 L220 118 L220 236 L140 236 L140 118 L122 136 L96 114 Z"
        fill="${colorHex}" stroke="#282C3F" stroke-width="3" stroke-linejoin="round"/>
      <path d="M162 62 Q180 86 198 62" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <line x1="180" y1="78" x2="180" y2="232" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="5 5"/>
    `;
  } else if (category === "Bottoms") {
    silhouette = `
      <path d="M134 68 L226 68 L238 242 L192 242 L180 140 L168 242 L122 242 Z"
        fill="${colorHex}" stroke="#282C3F" stroke-width="3" stroke-linejoin="round"/>
      <rect x="134" y="68" width="92" height="16" fill="#282C3F" fill-opacity="0.22"/>
      <line x1="180" y1="68" x2="180" y2="108" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="2"/>
    `;
  } else if (category === "Footwear") {
    silhouette = `
      <path d="M88 184 L126 118 L162 126 L186 164 L256 176 C272 179 278 196 270 208 L86 208 Z"
        fill="${colorHex}" stroke="#282C3F" stroke-width="3" stroke-linejoin="round"/>
      <rect x="82" y="206" width="192" height="14" rx="6" fill="#FFFFFF" stroke="#282C3F" stroke-width="3"/>
      <line x1="154" y1="138" x2="174" y2="152" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      <line x1="166" y1="152" x2="186" y2="164" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
    `;
  } else {
    silhouette = `
      <circle cx="180" cy="112" r="28" fill="none" stroke="#282C3F" stroke-width="4"/>
      <rect x="122" y="122" width="116" height="96" rx="14" fill="${colorHex}" stroke="#282C3F" stroke-width="3"/>
      <path d="M122 152 L180 174 L238 152" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="3"/>
      <circle cx="180" cy="174" r="6" fill="#FFD166" stroke="#282C3F" stroke-width="2"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="320" viewBox="0 0 360 320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="360" height="320" fill="url(#bg)"/>
    <circle cx="180" cy="155" r="108" fill="#FFFFFF" fill-opacity="0.72"/>
    ${silhouette}
    <rect x="20" y="20" width="96" height="24" rx="12" fill="#FFFFFF" stroke="#EAEAEC"/>
    <text x="68" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" font-weight="700" fill="#282C3F" letter-spacing="1">${escapeXml(occasion.toUpperCase())}</text>
    <text x="180" y="284" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#535766" letter-spacing="1.5">${safeBrand}</text>
    <text x="180" y="302" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#7E818C">${safeLabel}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
