const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { checkVectors, writeVectors } = require("./award-vectors");

test("vector checks reject drift in either copy without rewriting it", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "award-vectors-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = ["vectors", "assets/eip-8469/vectors"].map((dir) => {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    return path.join(root, dir, "award-vectors.json");
  });
  const expected = [{ price: "40" }];
  const stale = JSON.stringify([{ price: "41" }]);
  for (const file of files) {
    writeVectors(root, expected);
    fs.writeFileSync(file, stale);
    assert.throws(() => checkVectors(root, expected), /does not match/);
    assert.equal(fs.readFileSync(file, "utf8"), stale);
  }
  for (const file of files) fs.writeFileSync(file, stale);
  assert.throws(() => checkVectors(root, expected), /does not match/);
  writeVectors(root, expected);
  checkVectors(root, expected);
});
