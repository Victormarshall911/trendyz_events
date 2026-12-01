import { NextResponse } from "next/server";
import { getFullMenuPayloadSafe } from "@/lib/menu-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getFullMenuPayloadSafe();
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Failed to fetch menu:", err);
    return NextResponse.json({ error: "Failed to load menu" }, { status: 500 });
  }
}

