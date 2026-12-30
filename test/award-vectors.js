const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const files = [
  "vectors/award-vectors.json",
  "assets/eip-8469/vectors/award-vectors.json",
];

// Compare both copies against the cases exercised in the EVM. Comparing the
// files only to each other would miss two identically stale copies.
function checkVectors(root, expected) {
  for (const file of files) {
    const saved = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
    assert.deepStrictEqual(saved, expected,
      `${file} does not match the tested awards. For intentional changes, run npm run update-vectors.`);
  }
}

function writeVectors(root, expected) {
  const data = JSON.stringify(expected, null, 2);
  for (const file of files) fs.writeFileSync(path.join(root, file), data);
}

module.exports = { checkVectors, writeVectors };
