import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getLiveStoreData } from "@/lib/store-status";
import { buildPublicOrderDto, expireStaleOrders } from "@/lib/orders";
import { isMockPaymentEnvironmentAllowed } from "@/lib/payments/mock";
import { OrderTrackingClient } from "@/components/order/OrderTrackingClient";

export const metadata: Metadata = {
  title: "Order Status",
};

export const dynamic = "force-dynamic";

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await expireStaleOrders();

  const [order, { settings }] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: { items: true },
    }),
    getLiveStoreData(),
  ]);

  if (!order) {
    notFound();
  }

  return (
    <OrderTrackingClient
      initialOrder={buildPublicOrderDto(order, settings)}
      mockPayAllowed={isMockPaymentEnvironmentAllowed()}
    />
  );
}

