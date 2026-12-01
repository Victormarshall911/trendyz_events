import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getLiveStoreData } from "@/lib/store-status";
import { buildPublicOrderDto, expireStaleOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await expireStaleOrders();

    const [order, { settings }] = await Promise.all([
      prisma.order.findUnique({
        where: { id },
        include: { items: true },
      }),
      getLiveStoreData(),
    ]);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(buildPublicOrderDto(order, settings), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Failed to fetch order:", err);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

