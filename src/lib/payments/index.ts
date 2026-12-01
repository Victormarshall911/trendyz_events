import type { PaymentProvider } from "./types";
import { MockPaymentProvider } from "./mock";
import { RedsysPaymentProviderStub } from "./redsys";
import { StripePaymentProviderStub } from "./stripe";

export function getActivePaymentProviderKey(): "mock" | "redsys" | "stripe" {
  const raw = (process.env.PAYMENT_PROVIDER ?? "mock").toLowerCase();
  if (raw === "redsys") return "redsys";
  if (raw === "stripe") return "stripe";
  return "mock";
}

export function getPaymentProvider(): PaymentProvider {
  const key = getActivePaymentProviderKey();
  if (key === "redsys") return new RedsysPaymentProviderStub();
  if (key === "stripe") return new StripePaymentProviderStub();
  return new MockPaymentProvider();
}

