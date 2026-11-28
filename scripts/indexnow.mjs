import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { business, navItems, siteUrl } from "../src/data/business.ts";
import { changedPages, resolveCommit } from "./indexnow-changes.mjs";
import { deploymentHeader, indexNowKey, indexNowKeyPath, previousDeploymentHeader } from "./indexnow-config.mjs";

const endpoint = "https://api.indexnow.org/indexnow";
const canonicalOrigin = new URL(business.domain).origin;
const publicPaths = new Set(navItems.map(({ href }) => href));
const shaPattern = /^[a-f0-9]{40}$/;

function canonicalUrl(value) {
  const url = new URL(value, canonicalOrigin);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const canonical = siteUrl(path);
  const allowedInputs = path === "/" ? ["/", canonical, `${canonical}/`] : [path, `${path}/`, canonical, `${canonical}/`];
  if (url.origin !== canonicalOrigin || !publicPaths.has(path) || !allowedInputs.includes(value)) {
    throw new Error(`Expected a canonical public page path or URL, received ${JSON.stringify(value)}.`);
  }
  return siteUrl(path);
}

async function verifyProduction(productionSha) {
  const response = await fetch(siteUrl(indexNowKeyPath), {
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status !== 200 || await response.text() !== indexNowKey) {
    throw new Error(`Production key verification failed (HTTP ${response.status}). The apex must serve the exact key directly.`);
  }
  if (response.headers.get(deploymentHeader) !== productionSha) {
    throw new Error("The deployed apex commit does not match the requested SHA. Check production promotion and Vercel system variables.");
  }
  return response.headers.get(previousDeploymentHeader);
}

const statusMessages = {
  200: "Submission accepted.",
  202: "Submission received. IndexNow key validation is pending.",
  400: "Invalid request. Review the submission payload.",
  403: "Invalid or inaccessible key. Check the verification file on the canonical apex.",
  422: "Invalid URL or host mismatch. Check the canonical host, submitted URLs, and key location.",
  429: "Rate limited.",
};

function retryDelay(retryAfter, attempt) {
  if (!retryAfter) return 1000 * 2 ** (attempt - 1);
  const seconds = Number(retryAfter);
  const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - Date.now();
  return Number.isFinite(delay) ? Math.max(0, delay) : 1000 * 2 ** (attempt - 1);
}

async function submit(payload) {
  console.log(`Submitting ${payload.urlList.length} URL(s) to IndexNow: ${payload.urlList.join(", ")}`);
  const attempts = 3;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    let delay;
    let message;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
      });
      await response.body?.cancel();
      const { status } = response;
      message = `HTTP ${status}. ${statusMessages[status] ?? "Unexpected IndexNow response."}`;
      if (status === 200 || status === 202) {
        console.log(message);
        return;
      }
      if (status === 429 || status === 408 || (status >= 500 && status <= 599)) {
        delay = retryDelay(response.headers.get("Retry-After"), attempt);
      }
    } catch (error) {
      message = `IndexNow request failed: ${error.message}`;
      delay = retryDelay(null, attempt);
    }
    if (delay === undefined || attempt === attempts || delay > 30_000) {
      throw new Error(message + (delay > 30_000 ? " Retry-After exceeds the 30-second retry budget. Try again later." : ""));
    }
    console.warn(`${message} Retrying in ${delay} ms (${attempt}/${attempts}).`);
    await sleep(delay);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      all: { type: "boolean" },
      url: { type: "string", multiple: true },
      changed: { type: "boolean" },
      base: { type: "string" },
      head: { type: "string" },
      submit: { type: "boolean" },
      "dry-run": { type: "boolean" },
      "production-sha": { type: "string" },
      deployment: { type: "string" },
    },
  });
  const { all, url, changed, base, head, submit: live, deployment } = values;
  const productionSha = deployment ?? values["production-sha"];
  if ([all, url, changed, deployment].filter(Boolean).length !== 1 ||
      Boolean(live) === Boolean(values["dry-run"]) ||
      (changed ? !base : deployment ? Boolean(head || (base && !shaPattern.test(base))) : Boolean(base || head)) ||
      (deployment && (!live || values["production-sha"])) ||
      (live ? !shaPattern.test(productionSha ?? "") : Boolean(productionSha))) {
    throw new Error("Choose --all, repeated --url, or --changed --base REF [--head REF], with --dry-run or --submit --production-sha SHA. For the production workflow use --deployment SHA [--base SHA] --submit.");
  }

  const keyFile = new URL(`../public${indexNowKeyPath}`, import.meta.url);
  if (await readFile(keyFile, "utf8") !== indexNowKey) {
    throw new Error("The local verification file must contain the exact UTF-8 IndexNow key.");
  }

  if (live && (process.env.NODE_ENV === "development" ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production"))) {
    throw new Error("IndexNow submissions are disabled in development and preview environments.");
  }

  const target = head ?? "HEAD";
  if (live && (resolveCommit("HEAD") !== productionSha || (changed && resolveCommit(target) !== productionSha))) {
    throw new Error("Check out the exact production commit before submitting URLs.");
  }

  const manualPages = all ? [...publicPaths] : url ?? (changed ? changedPages(base, target) : []);
  let urlList = [...new Set(manualPages.map(canonicalUrl))];
  if (live && (deployment || urlList.length)) {
    const deployedBaseline = await verifyProduction(productionSha);
    if (deployment) {
      const previous = deployedBaseline || base;
      if (!shaPattern.test(previous ?? "")) {
        console.log("No previous successful production SHA is available. Use the documented initial submission if needed.");
        return;
      }
      urlList = changedPages(previous, productionSha).map(siteUrl);
    }
  }

  if (!urlList.length) {
    console.log("No public pages changed. No IndexNow request sent.");
    return;
  }

  const payload = {
    host: new URL(canonicalOrigin).hostname,
    key: indexNowKey,
    keyLocation: siteUrl(indexNowKeyPath),
    urlList,
  };

  if (live) {
    await submit(payload);
  } else {
    console.log(`Dry run. No network requests sent. Payload for ${endpoint}:\n${JSON.stringify(payload, null, 2)}`);
  }
}

main().catch((error) => {
  console.error(`IndexNow: ${error.message}`);
  process.exitCode = 1;
});
