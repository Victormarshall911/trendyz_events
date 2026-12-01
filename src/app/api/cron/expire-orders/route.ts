import { NextResponse } from "next/server";
import { expireStaleOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

/**
 * Scheduled cleanup endpoint invoked by Vercel Cron (or external scheduler)
 * to mark overdue PENDING_PAYMENT orders as EXPIRED.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  if (process.env.VERCEL_ENV === "production" || cronSecret) {
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const expiredCount = await expireStaleOrders();
    return NextResponse.json({ ok: true, expiredCount });
  } catch (err) {
    console.error("Cron expire-orders failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to expire orders" }, { status: 500 });
  }
}

