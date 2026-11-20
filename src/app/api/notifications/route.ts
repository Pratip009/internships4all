import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { Notification } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ unread: 0, items: [] }, { status: 401 });
  const [unread, items] = await Promise.all([
    Notification.countDocuments({ user: me.id, read: false }),
    Notification.find({ user: me.id }).sort({ createdAt: -1 }).limit(8).select("title body link read createdAt type").lean(),
  ]);
  return NextResponse.json({ unread, items }, { headers: { "Cache-Control": "no-store" } });
}
