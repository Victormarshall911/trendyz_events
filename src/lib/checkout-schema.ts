import { z } from "zod";

export const OrderItemInputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(25),
  selectedOptionIds: z.array(z.string().min(1)).default([]),
  customerNote: z.string().max(200).optional(),
});

export const PAYMENT_METHODS = ["BIZUM", "CARD", "APPLE_PAY", "GOOGLE_PAY"] as const;
export type PaymentMethodChoice = (typeof PAYMENT_METHODS)[number];

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s()-]/g, "").trim();
}

export function isValidPhone(raw: string): boolean {
  const cleaned = normalizePhone(raw);
  return /^(\+\d{1,3})?\d{8,13}$/.test(cleaned);
}

export const CheckoutFormSchema = z
  .object({
    fulfillmentType: z.enum(["DELIVERY", "PICKUP"]),
    timingMode: z.enum(["ASAP", "SCHEDULED"]),
    scheduledForIso: z.string().optional(),
    customerName: z
      .string()
      .trim()
      .min(2, "Please enter your name (at least 2 characters)")
      .max(80, "Name is a little too long"),
    customerPhone: z
      .string()
      .trim()
      .refine(isValidPhone, "Enter a valid phone number, e.g. +34 631 611 759"),
    customerEmail: z
      .string()
      .trim()
      .email("Enter a valid email address for your receipt"),
    deliveryPostcode: z.string().trim().optional(),
    deliveryAddress: z.string().trim().optional(),
    deliveryNotes: z.string().trim().max(200).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS),
    rememberDetails: z.boolean(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({
        message: "Please accept the Order Terms and Privacy Policy to continue",
      }),
    }),
  })
  .superRefine((val, ctx) => {
    if (val.fulfillmentType === "DELIVERY") {
      const pc = (val.deliveryPostcode ?? "").replace(/\s+/g, "");
      if (!/^\d{5}$/.test(pc)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryPostcode"],
          message: "Enter a 5-digit Palma postcode (e.g. 07008)",
        });
      }
      if (!val.deliveryAddress || val.deliveryAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryAddress"],
          message: "Enter your street name, building number, and flat/door",
        });
      }
    }

    if (val.timingMode === "SCHEDULED" && !val.scheduledForIso) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledForIso"],
        message: "Please choose a delivery or pickup time slot",
      });
    }
  });

export const CreateOrderPayloadSchema = CheckoutFormSchema.and(
  z.object({
    items: z.array(OrderItemInputSchema).min(1, "Your bag is empty"),
  })
);

export type CheckoutFormValues = z.infer<typeof CheckoutFormSchema>;
export type CreateOrderPayload = z.infer<typeof CreateOrderPayloadSchema>;

