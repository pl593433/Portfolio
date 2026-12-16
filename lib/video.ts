import "server-only";
// Only accept self-contained WebM or MP4 uploads. Never use the filename for MIME detection.
export function videoType(data: Buffer) {
  if (data.length < 64) return;
  if (
    data.readUInt32BE(0) === 0x1a45dfa3 &&
    data.subarray(0, 128).includes("webm") &&
    data.includes(Buffer.from("18538067", "hex")) &&
    data.includes(Buffer.from("1f43b675", "hex")) &&
    ["V_VP8", "V_VP9", "V_AV1"].some((v) => data.includes(v))
  )
    return "video/webm";
  if (data.toString("ascii", 4, 8) !== "ftyp") return;
  let movie = false,
    frames = false;
  for (let i = 0; i < data.length;) {
    if (i + 8 > data.length) return;
    const n = data.readUInt32BE(i) || data.length - i;
    if (n < 8 || i + n > data.length) return;
    const kind = data.toString("latin1", i + 4, i + 8);
    if (kind === "moov") {
      const meta = data.subarray(i + 8, i + n);
      movie =
        meta.includes("trak") && meta.includes("vide") && meta.includes("stsd");
    }
    if (kind === "mdat" && n > 8) frames = true;
    i += n;
  }
  if (movie && frames) return "video/mp4";
}
