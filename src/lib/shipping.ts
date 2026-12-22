import type { DeliveryMethod } from "./types";

export const FREE_STANDARD_SHIPPING_THRESHOLD_PAISE = 149900; // ₹1,499
export const STANDARD_SHIPPING_FEE_PAISE = 7900; // ₹79
export const EXPRESS_SHIPPING_FEE_PAISE = 14900; // ₹149
export const REMOTE_SURCHARGE_PAISE = 4900; // ₹49

export interface ShippingQuote {
  pincode: string;
  serviceable: boolean;
  zone: "metro" | "standard" | "remote";
  zoneLabel: string;
  deliveryMethod: DeliveryMethod;
  shippingPaise: number;
  shipping: number;
  baseFeePaise: number;
  remoteSurchargePaise: number;
  freeShippingThresholdPaise: number;
  amountToFreeShippingPaise: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  estimatedDeliveryLabel: string;
  codAvailable: boolean;
  note: string;
}

const METRO_PREFIXES = new Set([
  "11", // Delhi NCR
  "12", // Gurgaon / NCR
  "20", // Noida / NCR
  "40", // Mumbai
  "41", // Pune
  "50", // Hyderabad
  "56", // Bengaluru
  "60", // Chennai
  "70", // Kolkata
  "38", // Ahmedabad
]);

const REMOTE_PREFIXES = new Set([
  "19", // J&K / Ladakh
  "34", // Western Rajasthan
  "73", // Sikkim / North Bengal
  "74", // Andaman & Nicobar
  "78", // Assam / NE
  "79", // NE States
]);

const UNSERVICEABLE_PREFIXES = new Set(["00", "99"]);

export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim());
}

function formatShortDate(daysFromNow: number, baseDate: Date): string {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + daysFromNow);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function calculateShippingQuote(input: {
  pincode: string;
  subtotalPaise: number;
  deliveryMethod?: DeliveryMethod;
  now?: Date;
}): ShippingQuote {
  const pincode = input.pincode.trim();
  const subtotalPaise = Math.max(0, Math.round(input.subtotalPaise));
  const deliveryMethod: DeliveryMethod = input.deliveryMethod ?? "standard";
  const now = input.now ?? new Date();

  if (!isValidIndianPincode(pincode)) {
    return {
      pincode,
      serviceable: false,
      zone: "standard",
      zoneLabel: "Invalid Pincode",
      deliveryMethod,
      shippingPaise: 0,
      shipping: 0,
      baseFeePaise: 0,
      remoteSurchargePaise: 0,
      freeShippingThresholdPaise: FREE_STANDARD_SHIPPING_THRESHOLD_PAISE,
      amountToFreeShippingPaise: Math.max(
        0,
        FREE_STANDARD_SHIPPING_THRESHOLD_PAISE - subtotalPaise
      ),
      estimatedDaysMin: 0,
      estimatedDaysMax: 0,
      estimatedDeliveryLabel: "Enter a valid 6-digit Indian pincode",
      codAvailable: false,
      note: "Enter a valid 6-digit Indian pincode (starting with 1–9).",
    };
  }

  const prefix2 = pincode.slice(0, 2);
  if (UNSERVICEABLE_PREFIXES.has(prefix2)) {
    return {
      pincode,
      serviceable: false,
      zone: "remote",
      zoneLabel: "Not Serviceable",
      deliveryMethod,
      shippingPaise: 0,
      shipping: 0,
      baseFeePaise: 0,
      remoteSurchargePaise: 0,
      freeShippingThresholdPaise: FREE_STANDARD_SHIPPING_THRESHOLD_PAISE,
      amountToFreeShippingPaise: 0,
      estimatedDaysMin: 0,
      estimatedDaysMax: 0,
      estimatedDeliveryLabel: "Unavailable",
      codAvailable: false,
      note: `Delivery is currently unavailable for pincode ${pincode}.`,
    };
  }

  const zone: ShippingQuote["zone"] = METRO_PREFIXES.has(prefix2)
    ? "metro"
    : REMOTE_PREFIXES.has(prefix2)
    ? "remote"
    : "standard";

  const zoneLabel =
    zone === "metro"
      ? "Metro Express Zone"
      : zone === "remote"
      ? "Remote / Hill Zone"
      : "Standard National Zone";

  const amountToFreeShippingPaise = Math.max(
    0,
    FREE_STANDARD_SHIPPING_THRESHOLD_PAISE - subtotalPaise
  );

  const baseFeePaise =
    deliveryMethod === "express"
      ? EXPRESS_SHIPPING_FEE_PAISE
      : subtotalPaise === 0 ||
        subtotalPaise >= FREE_STANDARD_SHIPPING_THRESHOLD_PAISE
      ? 0
      : STANDARD_SHIPPING_FEE_PAISE;

  const remoteSurchargePaise =
    subtotalPaise > 0 && zone === "remote" ? REMOTE_SURCHARGE_PAISE : 0;

  const shippingPaise = baseFeePaise + remoteSurchargePaise;

  const [estimatedDaysMin, estimatedDaysMax] =
    deliveryMethod === "express"
      ? zone === "metro"
        ? [1, 2]
        : zone === "remote"
        ? [4, 6]
        : [2, 3]
      : zone === "metro"
      ? [2, 4]
      : zone === "remote"
      ? [6, 9]
      : [3, 6];

  const estimatedDeliveryLabel = `${formatShortDate(
    estimatedDaysMin,
    now
  )} – ${formatShortDate(estimatedDaysMax, now)}`;

  const codAvailable = zone !== "remote" && subtotalPaise <= 1500000;

  const note =
    subtotalPaise === 0
      ? "Add items to your bag to calculate delivery charges."
      : zone === "remote"
      ? `Estimated fee includes ₹${Math.round(
          REMOTE_SURCHARGE_PAISE / 100
        )} remote-area surcharge. Final charges are confirmed on Myntra.`
      : shippingPaise === 0
      ? "Eligible for FREE standard delivery. Final charges are confirmed on Myntra."
      : deliveryMethod === "express"
      ? "Estimated express fee. Final charges are confirmed on Myntra."
      : `Add ₹${Math.round(
          amountToFreeShippingPaise / 100
        ).toLocaleString("en-IN")} more for free standard delivery.`;

  return {
    pincode,
    serviceable: true,
    zone,
    zoneLabel,
    deliveryMethod,
    shippingPaise,
    shipping: Math.round(shippingPaise / 100),
    baseFeePaise,
    remoteSurchargePaise,
    freeShippingThresholdPaise: FREE_STANDARD_SHIPPING_THRESHOLD_PAISE,
    amountToFreeShippingPaise,
    estimatedDaysMin,
    estimatedDaysMax,
    estimatedDeliveryLabel,
    codAvailable,
    note,
  };
}
