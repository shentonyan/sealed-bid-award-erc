import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(root, "assets", "erc-8469");
const oldAssetsDir = path.join(root, "assets", "eip-8469");
const ercFile = path.join(root, "erc", "erc-8469.md");

// These proposals are resolved by the upstream ERC build rather than this repository.
// Keep this list explicit so the check stays deterministic and never uses the network.
const upstreamEipLinks = new Set([
  "./eip-20.md",
  "./eip-1052.md",
  "./eip-165.md",
  "./eip-8183.md",
  "./eip-8414.md",
]);

const errors = [];
let mirroredAssets = 0;
let relativeLinks = 0;

function walk(dir) {
  if (!fs.existsSync(dir)) {
    errors.push(`missing directory: ${path.relative(root, dir)}`);
    return [];
  }
  return fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const file = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(file) : [file];
    })
    .sort();
}

function normalized(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n?/g, "\n");
}

function sameContents(asset, source, label) {
  if (!fs.existsSync(asset)) {
    errors.push(`${label}: missing asset ${path.relative(root, asset)}`);
    return;
  }
  if (!fs.existsSync(source)) {
    errors.push(`${label}: missing source counterpart ${path.relative(root, source)}`);
    return;
  }
  if (normalized(asset) !== normalized(source)) {
    errors.push(`${label}: differs from ${path.relative(root, source)}`);
  }
}

for (const asset of walk(assetsDir)) {
  const relative = path.relative(assetsDir, asset).split(path.sep).join("/");
  if (relative.startsWith("adapters/")) continue;
  const source = relative.startsWith("vectors/")
    ? path.join(root, "vectors", relative.slice("vectors/".length))
    : path.join(root, "src", relative);
  sameContents(asset, source, `asset ${relative}`);
  mirroredAssets++;
}

for (const source of walk(path.join(root, "src"))) {
  const relative = path.relative(path.join(root, "src"), source).split(path.sep).join("/");
  if (relative.startsWith("adapters/")) continue;
  const asset = path.join(assetsDir, relative);
  if (!fs.existsSync(asset)) {
    errors.push(`missing asset for source ${relative}`);
  }
}

const assetVectors = path.join(assetsDir, "vectors", "award-vectors.json");
const sourceVectors = path.join(root, "vectors", "award-vectors.json");
sameContents(assetVectors, sourceVectors, "award vectors");

if (fs.existsSync(oldAssetsDir)) {
  errors.push("retired asset directory assets/eip-8469 is still present");
}

const markdown = fs.readFileSync(ercFile, "utf8");
const destinations = [];
const inlineLink = /!?\[[^\]]*\]\([ \t]*(<[^>]*>|[^\s)]+)(?:[ \t]+(?:"[^"]*"|'[^']*'))?[ \t]*\)/g;
const referenceLink = /^[ \t]{0,3}\[[^\]]+\]:[ \t]*(<[^>]*>|\S+)/gm;
for (const pattern of [inlineLink, referenceLink]) {
  for (const match of markdown.matchAll(pattern)) {
    destinations.push(match[1].replace(/^<|>$/g, ""));
  }
}

for (const destination of destinations) {
  if (destination.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(destination) || destination.startsWith("//")) {
    continue;
  }
  relativeLinks++;
  let pathname = destination.split(/[?#]/, 1)[0];
  if (upstreamEipLinks.has(pathname)) continue;
  if (pathname.startsWith("../assets/eip-8469/")) {
    pathname = pathname.replace("../assets/eip-8469/", "../assets/erc-8469/");
  }

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    errors.push(`invalid relative Markdown link: ${destination}`);
    continue;
  }
  const target = path.resolve(path.dirname(ercFile), decoded);
  const fromRoot = path.relative(root, target);
  if (fromRoot === ".." || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot)) {
    errors.push(`relative Markdown link leaves the repository: ${destination}`);
  } else if (!fs.existsSync(target)) {
    errors.push(`unresolved relative Markdown link: ${destination}`);
  }
}

if (errors.length > 0) {
  console.error("submission conformance failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `submission conformance: ${mirroredAssets} assets match source, ` +
  "award vectors match, " +
  `${relativeLinks} relative Markdown links resolve, ` +
  "retired asset path absent",
);
