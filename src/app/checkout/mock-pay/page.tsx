import React from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { expireStaleOrders } from "@/lib/orders";
import { isMockPaymentEnvironmentAllowed } from "@/lib/payments/mock";
import { MockPayClient } from "./MockPayClient";

export const dynamic = "force-dynamic";

export default async function MockPayPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  if (!isMockPaymentEnvironmentAllowed()) {
    notFound();
  }

  const { orderId } = await searchParams;
  if (!orderId) {
    redirect("/checkout");
  }

  await expireStaleOrders();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      totalCents: true,
      paymentStatus: true,
      paymentMethodHint: true,
      customerName: true,
    },
  });

  if (!order) {
    notFound();
  }

  if (order.paymentStatus !== "PENDING") {
    redirect(`/order/${encodeURIComponent(order.id)}`);
  }

  return (
    <MockPayClient
      orderId={order.id}
      orderNumber={order.orderNumber}
      totalCents={order.totalCents}
      paymentMethodHint={order.paymentMethodHint}
      customerName={order.customerName}
    />
  );
}

