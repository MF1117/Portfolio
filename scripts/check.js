const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
let failed = false;
const fail = (m) => { console.error("FAIL: " + m); failed = true; };

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));
const styles = [...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));

[...scripts, ...styles].forEach((f) => {
  if (!fs.existsSync(path.join(root, f))) fail("index.html references missing file " + f);
});

scripts.forEach((f) => {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) return;
  try { new vm.Script(fs.readFileSync(p, "utf8"), { filename: f }); }
  catch (e) { fail("syntax error in " + f + ": " + e.message); }
});

const sandbox = { window: {} };
try {
  vm.runInNewContext(fs.readFileSync(path.join(root, "config.js"), "utf8") + "\nthis.__c = CONFIG;", sandbox);
} catch (e) { fail("config.js: " + e.message); }

const c = sandbox.__c;
if (c) {
  if (!c.displayName) fail("config.displayName is empty");
  if (c.certificates && c.certificateCount !== c.certificates.length) {
    fail("certificateCount (" + c.certificateCount + ") does not match certificates list (" + c.certificates.length + ")");
  }
  (c.work || []).forEach((w) => { if (!w.title) fail("a work entry has no title"); });
  (c.tracks || []).forEach((t) => {
    if (t.src && !/^https?:/.test(t.src) && !fs.existsSync(path.join(root, t.src))) fail("track file missing: " + t.src);
  });
  console.log("projects:", (c.work || []).filter((w) => w.type === "project").map((w) => w.title).join(", "));
}

if (failed) process.exit(1);
console.log("all checks passed");
