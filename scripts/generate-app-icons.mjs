/**
 * Rasterize app/icon.svg (light theme) into favicon.ico + PNGs.
 * Run: node scripts/generate-app-icons.mjs
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const svgPath = path.join(root, "app/icon.svg");

/** Drop <style> so dark-mode CSS cannot override inline fills in librsvg. */
function lightOnlySvg(svg) {
  return svg.replace(/<style[\s\S]*?<\/style>/gi, "");
}

async function pngBuffer(svg, size) {
  return sharp(Buffer.from(svg), { density: Math.max(128, size * 4) })
    .resize(size, size, { fit: "fill" })
    .png()
    .toBuffer();
}

async function main() {
  const svg = lightOnlySvg(fs.readFileSync(svgPath, "utf8"));
  fs.mkdirSync(path.join(root, "public/icons"), { recursive: true });

  for (const size of [16, 32, 48]) {
    fs.writeFileSync(
      path.join(root, `tmp-icon-${size}.png`),
      await pngBuffer(svg, size)
    );
  }

  fs.writeFileSync(
    path.join(root, "app/apple-icon.png"),
    await pngBuffer(svg, 180)
  );

  for (const size of [192, 512]) {
    fs.writeFileSync(
      path.join(root, `public/icons/icon-${size}.png`),
      await pngBuffer(svg, size)
    );
  }

  const py = `
from PIL import Image
from pathlib import Path
root = Path(${JSON.stringify(root)})
images = [Image.open(root / f"tmp-icon-{s}.png").convert("RGBA") for s in (16, 32, 48)]
images[2].save(
    root / "app/favicon.ico",
    format="ICO",
    sizes=[(16, 16), (32, 32), (48, 48)],
    append_images=images[:2],
)
for s in (16, 32, 48):
    (root / f"tmp-icon-{s}.png").unlink(missing_ok=True)
print("wrote app/favicon.ico (16/32/48)")
`;
  const res = spawnSync("python3", ["-c", py], { encoding: "utf8" });
  if (res.status !== 0) {
    console.error(res.stdout, res.stderr);
    process.exit(res.status ?? 1);
  }
  console.log(res.stdout.trim());
  console.log("wrote app/apple-icon.png");
  console.log("wrote public/icons/icon-192.png");
  console.log("wrote public/icons/icon-512.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
