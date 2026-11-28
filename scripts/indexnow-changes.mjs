import { execFileSync, spawnSync } from "node:child_process";
import { navItems } from "../src/data/business.ts";

const pages = navItems.map(({ href }) => ({
  href,
  directory: href === "/" ? "src/app/" : `src/app${href}/`,
}));

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trimEnd();
}

export function resolveCommit(ref) {
  return git("rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`);
}

function owningPage(file) {
  return pages.find(({ href, directory }) => href === "/" ? file === "src/app/page.tsx" : file.startsWith(directory));
}

export function changedPages(base, head) {
  const from = resolveCommit(base);
  const to = resolveCommit(head);
  const files = git("diff", "--name-only", "--no-renames", "-z", from, to).split("\0").filter(Boolean);
  const changed = new Set();
  const visited = new Set();

  function references(needle) {
    // Look on both sides so a removed reference or asset can still affect its old page.
    return new Set([from, to].flatMap((commit) => {
      const result = spawnSync("git", ["grep", "-lz", "-F", "-e", needle, commit, "--", "src"], { encoding: "utf8" });
      if (result.status === 1) return [];
      if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
      return result.stdout.split("\0").filter(Boolean).map((file) => file.slice(commit.length + 1));
    }));
  }

  function addSource(file) {
    if (visited.has(file)) return;
    visited.add(file);
    const page = owningPage(file);
    if (page) {
      changed.add(page.href);
      return;
    }

    // The shared layout generates Restaurant JSON-LD without using the menu values.
    // Menu and gallery entries affect pages that render them directly.
    if (file === "src/data/menu.ts" || file === "src/data/gallery.ts") {
      for (const source of references(`@/${file.slice(4, -3)}`)) {
        const consumer = owningPage(source);
        if (consumer) changed.add(consumer.href);
        else if (source !== "src/lib/structured-data.ts") addSource(source);
      }
      return;
    }

    if (/^src\/(app|components|data|lib)\//.test(file) && !/^src\/app\/(robots|sitemap)\.ts$/.test(file)) {
      for (const { href } of pages) changed.add(href);
    }
  }

  for (const file of files) {
    if (file.startsWith("public/")) {
      for (const source of references(`/${file.slice("public/".length)}`)) addSource(source);
    } else if (/^(next\.config\.ts|postcss\.config\.mjs|package-lock\.json|tsconfig\.json)$/.test(file)) {
      // The integration itself only adds headers to the verification key. Compare
      // application build settings separately from this header configuration.
      if (file === "next.config.ts") {
        const withoutHeaders = (commit) => git("show", `${commit}:${file}`)
          .replace(/^import .*from "\.\/scripts\/indexnow-config\.mjs";\n\n/m, "")
          .replace(/^  headers: indexNowHeaders,\n/m, "");
        if (withoutHeaders(from) === withoutHeaders(to)) continue;
      }
      for (const { href } of pages) changed.add(href);
    } else if (file === "package.json") {
      const buildSettings = (commit) => {
        const { dependencies, devDependencies, engines, scripts } = JSON.parse(git("show", `${commit}:${file}`));
        return JSON.stringify([dependencies, devDependencies, engines, scripts?.build, scripts?.prebuild, scripts?.postbuild]);
      };
      if (buildSettings(from) !== buildSettings(to)) {
        for (const { href } of pages) changed.add(href);
      }
    } else {
      addSource(file);
    }
  }

  return pages.map(({ href }) => href).filter((href) => changed.has(href));
}
