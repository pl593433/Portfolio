import sharp from "sharp";
const source = "art/identity.png";
const { width, height } = await sharp(source).metadata();
const original = await sharp(source).removeAlpha().raw().toBuffer();
for (const w of [640, width, width * 2, width * 4]) {
  const output = "public/identity-" + w + ".webp";
  const { height: h } = await sharp(source)
    .resize(w, null, { kernel: "lanczos3" })
    .webp({ quality: 95, smartSubsample: true })
    .toFile(output);
  if (Math.abs(h - (height * w) / width) > 0.51) throw Error("Aspect ratio");
  const check = await sharp(output)
    .resize(width, height, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const mae =
    original.reduce((n, c, i) => n + Math.abs(c - check[i]), 0) /
    original.length;
  console.log(w, h, mae);
  if (mae > 4) throw Error("Check fidelity");
}
