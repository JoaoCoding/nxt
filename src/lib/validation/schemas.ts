import { z } from "zod";

/** Panier */
export const addToCartSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

export const updateCartItemSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(0).max(99),
});

export const applyDiscountSchema = z.object({
  code: z.string().trim().min(1).max(40),
});

/** Adresse (checkout + compte) */
export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  line1: z.string().trim().min(2).max(200),
  line2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().min(2).max(20),
  // NXT ne livre qu'en France métropolitaine : un seul code possible, pas de sélecteur de pays côté UI.
  countryCode: z.literal("FR").default("FR"),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const checkoutSchema = z.object({
  email: z.string().trim().email(),
  shippingAddress: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressSchema.optional(),
  shippingMethod: z.enum(["standard", "express"]),
  discountCode: z.string().trim().max(40).optional().or(z.literal("")),
});

/** Auth */
export const signUpSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
});

export const signInSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72),
});

/** Admin — produits */
export const productOptionValueInput = z.object({
  value: z.string().trim().min(1).max(60),
});

export const productOptionInput = z.object({
  name: z.string().trim().min(1).max(60),
  values: z.array(productOptionValueInput).min(1),
});

export const productVariantInput = z.object({
  sku: z.string().trim().min(1).max(80),
  title: z.string().trim().max(120).optional(),
  priceCents: z.number().int().min(0),
  compareAtPriceCents: z.number().int().min(0).nullable().optional(),
  weightGrams: z.number().int().min(0).nullable().optional(),
  availableStock: z.number().int().min(0),
  isActive: z.boolean().default(true),
  allowPreorder: z.boolean().default(false),
  optionValueIndexes: z.array(z.number().int().min(0)), // index into flattened option values, mapped server-side
});

export const productInput = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug invalide (minuscules, chiffres, tirets)"),
  description: z.string().trim().max(20000).optional().or(z.literal("")),
  status: z.enum(["draft", "active", "archived"]),
  kind: z.enum(["clothing", "nutrition", "other"]),
  categoryId: z.string().uuid().nullable().optional(),
  isFeatured: z.boolean().default(false),
  requiresShipping: z.boolean().default(true),
});

/** Admin — catégories / collections */
export const categoryInput = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  kind: z.enum(["clothing", "nutrition", "other"]),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  isVisible: z.boolean().default(true),
  position: z.number().int().min(0).default(0),
});

export const collectionInput = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isVisible: z.boolean().default(true),
});

/** Admin — promotions */
export const discountInput = z
  .object({
    code: z.string().trim().min(2).max(40),
    type: z.enum(["percentage", "fixed", "free_shipping"]),
    percentage: z.number().min(0).max(100).nullable().optional(),
    amountCents: z.number().int().min(0).nullable().optional(),
    minSubtotalCents: z.number().int().min(0).default(0),
    appliesTo: z.enum(["all", "products", "collections"]).default("all"),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime().nullable().optional(),
    usageLimit: z.number().int().min(1).nullable().optional(),
    usageLimitPerCustomer: z.number().int().min(1).nullable().optional(),
    isActive: z.boolean().default(true),
    productIds: z.array(z.string().uuid()).optional(),
    collectionIds: z.array(z.string().uuid()).optional(),
  })
  .refine((d) => d.type !== "percentage" || (d.percentage != null && d.percentage > 0), {
    message: "Pourcentage requis pour une réduction en %",
    path: ["percentage"],
  })
  .refine((d) => d.type !== "fixed" || (d.amountCents != null && d.amountCents > 0), {
    message: "Montant requis pour une réduction fixe",
    path: ["amountCents"],
  })
  .refine((d) => d.appliesTo !== "products" || (d.productIds && d.productIds.length > 0), {
    message: "Sélectionnez au moins un article",
    path: ["productIds"],
  })
  .refine((d) => d.appliesTo !== "collections" || (d.collectionIds && d.collectionIds.length > 0), {
    message: "Sélectionnez au moins une collection",
    path: ["collectionIds"],
  });

/** Admin — précommandes */
export const preorderInput = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(160),
  goalUnits: z.number().int().min(1),
  maxUnits: z.number().int().min(1).nullable().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().nullable().optional(),
  status: z.enum(["scheduled", "active", "goal_reached", "production", "fulfilled", "cancelled"]),
});

/** Admin — stock */
export const inventoryAdjustSchema = z.object({
  variantId: z.string().uuid(),
  delta: z.number().int().refine((v) => v !== 0, "Le delta ne peut pas être 0"),
  reason: z.enum(["restock", "adjustment", "return"]),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

/** Admin — SEO */
export const seoMetaInput = z.object({
  entityType: z.enum(["product", "category", "collection", "page"]),
  entityId: z.string().uuid().nullable().optional(),
  path: z.string().trim().max(300).nullable().optional(),
  title: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(320).optional().or(z.literal("")),
  ogImageUrl: z.string().url().optional().or(z.literal("")),
  canonicalPath: z.string().trim().max(300).optional().or(z.literal("")),
  noIndex: z.boolean().default(false),
});

export const redirectInput = z.object({
  fromPath: z.string().trim().min(1).max(300),
  toPath: z.string().trim().min(1).max(300),
  statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
});
