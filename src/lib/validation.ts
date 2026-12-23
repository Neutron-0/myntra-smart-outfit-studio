import { z } from "zod";

export const SizeAdvisorRequestSchema = z.object({
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(200),
  preferredFit: z.enum(["Slim", "Regular", "Relaxed"]),
  productId: z.string().uuid().optional().nullable(),
  saveProfile: z.boolean().optional().default(false),
});

export const CreateOutfitRequestSchema = z.object({
  title: z.string().trim().min(2).max(120),
  occasion: z.enum(["Casual", "Ethnic", "Party", "Office"]),
  isPublic: z.boolean().optional().default(true),
  items: z
    .object({
      topId: z.string().uuid().nullable().optional(),
      bottomId: z.string().uuid().nullable().optional(),
      footwearId: z.string().uuid().nullable().optional(),
      accessoryId: z.string().uuid().nullable().optional(),
    })
    .refine(
      (obj) =>
        [obj.topId, obj.bottomId, obj.footwearId, obj.accessoryId].filter(
          Boolean
        ).length >= 2,
      { message: "Select at least 2 items to save an outfit." }
    ),
});

export const CheckoutOrderRequestSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email(),
  addressSummary: z.string().trim().min(5).max(300),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian pincode")
    .nullable()
    .optional(),
  deliveryMethod: z.enum(["standard", "express"]).optional().default("standard"),
  couponCode: z.string().trim().max(32).nullable().optional(),
  idempotencyKey: z.string().trim().min(8).max(128).nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
        recommendedSize: z.string().max(16).nullable().optional(),
        fitConfidence: z.number().int().min(0).max(100).nullable().optional(),
      })
    )
    .min(1),
});

export const FitFeedbackRequestSchema = z.object({
  orderId: z.string().uuid(),
  orderItemId: z.string().uuid(),
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  selectedSize: z.enum(["S", "M", "L", "XL", "Free Size"]),
  fitRating: z.enum([
    "Perfect Fit",
    "Runs Small",
    "Runs Large",
    "Too Short",
    "Too Long",
  ]),
  outcome: z.enum(["Keep", "Exchange", "Return"]),
  returnReason: z.string().trim().min(2).max(120),
  comment: z.string().trim().max(500).optional().default(""),
});

export const StylistRequestSchema = z.object({
  query: z.string().trim().min(2).max(300),
  fitProfile: z
    .object({
      heightCm: z.number().min(120).max(230),
      weightKg: z.number().min(30).max(200),
      preferredFit: z.enum(["Slim", "Regular", "Relaxed"]),
      recommendedSize: z.enum(["S", "M", "L", "XL"]).optional(),
    })
    .nullable()
    .optional(),
});

export const ShippingQuoteRequestSchema = z.object({
  pincode: z.string().trim().min(1).max(10),
  subtotalPaise: z.number().int().min(0).max(100_000_000),
  deliveryMethod: z.enum(["standard", "express"]).optional().default("standard"),
});

export const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export const SignupSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(80).optional(),
});

export const ProductQuerySchema = z.object({
  department: z.enum(["All", "Men", "Women", "Unisex"]).optional(),
  category: z.enum(["All", "Tops", "Bottoms", "Footwear", "Accessories"]).optional(),
  occasion: z.enum(["All", "Casual", "Ethnic", "Party", "Office"]).optional(),
  brand: z.string().trim().max(80).optional(),
  garmentFit: z.enum(["All", "Slim", "Regular", "Relaxed", "Oversized"]).optional(),
  size: z.enum(["All", "S", "M", "L", "XL", "Free Size"]).optional(),
  minPrice: z.coerce.number().finite().min(0).max(1000000).optional(),
  maxPrice: z.coerce.number().finite().min(0).max(1000000).optional(),
  q: z.string().trim().max(120).optional(),
  sort: z
    .enum(["default", "recommended", "price_asc", "price_desc", "name_asc"])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).max(10000).optional(),
});

export const CartSyncRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .max(50),
});
