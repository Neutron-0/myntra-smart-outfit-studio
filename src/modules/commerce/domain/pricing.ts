/**
 * Authoritative commerce pricing & coupon rules.
 * All monetary calculations strictly use integer paise (INR * 100)
 * to eliminate IEEE-754 floating-point rounding drift.
 */

export interface CouponDefinition {
  code: string;
  discountRate: number;
  label: string;
  description: string;
}

export const SUPPORTED_COUPONS: Readonly<Record<string, CouponDefinition>> = {
  OUTFIT15: {
    code: "OUTFIT15",
    discountRate: 0.15,
    label: "15% off outfit bundle",
    description: "Demo promotion: 15% off order subtotal",
  },
  MYNTRA10: {
    code: "MYNTRA10",
    discountRate: 0.1,
    label: "10% off order",
    description: "Demo promotion: 10% off order subtotal",
  },
};

export interface PricedLineItem {
  unitPricePaise: number;
  quantity: number;
}

export interface OrderPricingBreakdown {
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  subtotalRupees: number;
  discountRupees: number;
  totalRupees: number;
  appliedCoupon: CouponDefinition | null;
  couponError: string | null;
}

export function normalizeCouponCode(raw: string | null | undefined): string {
  return (raw ?? "").trim().toUpperCase();
}

export function resolveCoupon(
  raw: string | null | undefined
): { coupon: CouponDefinition | null; error: string | null } {
  const code = normalizeCouponCode(raw);
  if (!code) {
    return { coupon: null, error: null };
  }
  const found = SUPPORTED_COUPONS[code];
  if (!found) {
    return { coupon: null, error: `Invalid coupon code: ${code}` };
  }
  return { coupon: found, error: null };
}

export function calculateOrderTotalsPaise(
  items: PricedLineItem[],
  couponCode?: string | null
): OrderPricingBreakdown {
  let subtotalPaise = 0;

  for (const item of items) {
    if (!Number.isInteger(item.unitPricePaise) || item.unitPricePaise < 0) {
      throw new Error("unitPricePaise must be a non-negative integer.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("quantity must be a positive integer.");
    }
    subtotalPaise += item.unitPricePaise * item.quantity;
  }

  const { coupon, error } = resolveCoupon(couponCode);
  const discountPaise = coupon
    ? Math.round(subtotalPaise * coupon.discountRate)
    : 0;
  const totalPaise = Math.max(0, subtotalPaise - discountPaise);

  return {
    subtotalPaise,
    discountPaise,
    totalPaise,
    subtotalRupees: Math.round(subtotalPaise / 100),
    discountRupees: Math.round(discountPaise / 100),
    totalRupees: Math.round(totalPaise / 100),
    appliedCoupon: coupon,
    couponError: error,
  };
}
