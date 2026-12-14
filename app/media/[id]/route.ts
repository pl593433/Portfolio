import { authorized, db, readOnly } from "@/lib/server";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (readOnly)
    return new Response("Media storage unavailable.", { status: 503 });
  const row = db()
    .prepare("SELECT * FROM media WHERE id=?")
    .get((await params).id);
  if (!row || (!row.published && !(await authorized())))
    return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.bytes as Uint8Array), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
    },
  });
}
