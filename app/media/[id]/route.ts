import { authorized, db, localRequest } from "@/lib/server";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await localRequest()))
    return new Response("Media storage unavailable.", { status: 503 });
  const row = db()
    .prepare("SELECT * FROM media WHERE id=?")
    .get((await params).id);
  if (!row || (!row.published && !(await authorized())))
    return new Response(null, { status: 404 });
  const bytes = row.bytes as Uint8Array,
    size = bytes.length;
  const headers = new Headers({
    "Content-Type": String(row.mime),
    "Cache-Control": row.published
      ? "public, no-cache, must-revalidate"
      : "private, no-store",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  });
  if (row.published) {
    const etag = '"' + row.id + '"';
    headers.set("ETag", etag);
    if (req.headers.get("if-none-match") === etag)
      return new Response(null, { status: 304, headers });
  }
  const range = req.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match?.[1]
      ? Number(match[1])
      : Math.max(0, size - Number(match?.[2]));
    const end =
      match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (!match || start > end || start >= size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + size },
      });
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
      headers,
      status: 206,
    });
  }
  headers.set("Content-Length", String(size));
  return new Response(new Uint8Array(bytes), { headers });
}
