import { cpSync, existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FILES = [
  "sync-bundle.cjs",
  "sync-auth.cjs",
  "spu-summary-bundle.cjs",
  "videos-bundle.cjs",
  "tasks-bundle.cjs",
  "spu-bundle.cjs",
  "kpi-bundle.cjs",
  "team-bundle.cjs",
  "qlhn-bundle.cjs",
  "rnd-bundle.cjs",
  "rnd-library-bundle.cjs",
  "sample-push-bundle.cjs",
  "extra-pages-bundle.cjs",
  "mut-bundle.cjs",
];
const BUILD = [
  "build.mjs",
  "build-auth.mjs",
  "build-spu-summary.mjs",
  "build-videos.mjs",
  "build-tasks.mjs",
  "build-pages.mjs",
];

const beRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destDir = path.join(beRoot, "packages/core/dist");

function siblingCore() {
  const fromEnv = process.env.NCPTSP_ROOT
    ? path.join(process.env.NCPTSP_ROOT, "packages/ncptsp-core")
    : null;
  return [
    fromEnv,
    path.resolve(beRoot, "../NCPTSP/ncptsp/packages/ncptsp-core"),
    path.resolve(beRoot, "../ncptsp/packages/ncptsp-core"),
  ].find((p) => p && existsSync(path.join(p, "build.mjs")));
}

function copyFrom(srcDist) {
  mkdirSync(destDir, { recursive: true });
  for (const f of FILES) {
    const src = path.join(srcDist, f);
    if (!existsSync(src)) {
      throw new Error(`Thiếu ${src}`);
    }
    cpSync(src, path.join(destDir, f));
  }
  // pnpm `file:packages/core` copies dist — keep node_modules in sync after rebuild
  const nm = path.join(beRoot, "node_modules/@ncptsp/core/dist");
  if (existsSync(path.dirname(nm))) {
    mkdirSync(nm, { recursive: true });
    for (const f of FILES) {
      cpSync(path.join(destDir, f), path.join(nm, f));
    }
  }
}

const core = siblingCore();
if (core) {
  for (const script of BUILD) {
    const r = spawnSync(process.execPath, [script], {
      cwd: core,
      stdio: "inherit",
    });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  copyFrom(path.join(core, "dist"));
  console.log("sync-core: rebuilt from", core);
} else {
  const missing = FILES.filter((f) => !existsSync(path.join(destDir, f)));
  if (missing.length) {
    console.error(
      "Thiếu packages/core/dist/" +
        missing.join(", ") +
        " và không có sibling ncptsp. Từ ncptsp: pnpm run sync:core",
    );
    process.exit(1);
  }
  console.log("sync-core: dùng dist đã vendor");
}
