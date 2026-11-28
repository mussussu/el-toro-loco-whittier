"use client";

import { GoogleAnalytics, sendGAEvent } from "@next/third-parties/google";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { business, navItems, siteUrl } from "@/data/business";

const activePreferenceKey = "el-toro-loco-analytics";
const pausedPreferenceKey = "el-toro-loco-analytics-paused";
const preferenceEvent = "analytics-preference-change";
type Preference = "unset" | "allow" | "decline" | "browser-opt-out";
const inMemoryPreferences = new Map<string, Preference>();

function getPreference(key: string): Preference {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (browser.globalPrivacyControl || navigator.doNotTrack === "1") return "browser-opt-out";

  try {
    const choice = localStorage.getItem(key);
    return choice === "allow" || choice === "decline" ? choice : "unset";
  } catch {
    return inMemoryPreferences.get(key) ?? "unset";
  }
}

function subscribe(onChange: () => void) {
  for (const event of ["storage", preferenceEvent, "pageshow", "focus"]) {
    window.addEventListener(event, onChange);
  }
  return () => {
    for (const event of ["storage", preferenceEvent, "pageshow", "focus"]) {
      window.removeEventListener(event, onChange);
    }
  };
}

function queueGoogleCommand(...args: (string | Record<string, string | boolean>)[]) {
  window.dataLayer ??= [];
  sendGAEvent(...args);
}

const advertisingDenied = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

export function SiteAnalytics({ gaId }: { gaId?: string }) {
  const preferenceKey = gaId ? activePreferenceKey : pausedPreferenceKey;
  const preference = useSyncExternalStore(subscribe, () => getPreference(preferenceKey), () => "unset");
  const pathname = usePathname();
  const previousLocation = useRef("");
  const visit = useRef<{ pathname: string | null; measured: boolean }>({ pathname: null, measured: false });
  const consentInitialized = useRef(false);
  const page = navItems.find(({ href }) => href === pathname);
  const enabled = Boolean(gaId) && preference === "allow";
  const disableKey = gaId ? `ga-disable-${gaId}` : undefined;

  useLayoutEffect(() => {
    if (!disableKey) return;
    window[disableKey] = !enabled;
    if (enabled) {
      if (!consentInitialized.current) {
        // Queue policy before the official component configures the tag.
        queueGoogleCommand("consent", "default", { ...advertisingDenied, analytics_storage: "denied" });
        queueGoogleCommand("set", {
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
        consentInitialized.current = true;
      }
      queueGoogleCommand("consent", "update", { ...advertisingDenied, analytics_storage: "granted" });
    } else {
      previousLocation.current = "";
      if (consentInitialized.current) {
        queueGoogleCommand("consent", "update", { ...advertisingDenied, analytics_storage: "denied" });
      }
    }
  }, [disableKey, enabled]);

  useLayoutEffect(() => {
    if (!enabled) return;
    // Use only a known page or a neutral site URL, even for Google-generated events.
    queueGoogleCommand("set", {
      page_location: siteUrl(page?.href ?? "/"),
      page_referrer: previousLocation.current,
      page_title: page?.label ?? business.name,
    });
  }, [enabled, page]);

  useEffect(() => {
    if (visit.current.pathname !== pathname) {
      visit.current = { pathname, measured: false };
    }

    // Withdrawal clears attribution, while this visit stays counted if consent is granted again.
    if (!enabled || !page || visit.current.measured || getPreference(preferenceKey) !== "allow") return;
    const location = siteUrl(page.href);
    const params = { page_location: location, page_referrer: previousLocation.current, page_title: page.label };
    visit.current.measured = true;
    previousLocation.current = location;
    sendGAEvent("event", "page_view", params);
    if (page.href === "/menu") sendGAEvent("event", "menu_view", params);
  }, [enabled, page, pathname, preferenceKey]);

  useEffect(() => {
    if (!enabled) return;
    function trackLink(event: MouseEvent) {
      if (getPreference(preferenceKey) !== "allow" || (event.type === "auxclick" && event.button !== 1)) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const href = link?.getAttribute("href");
      if (!href) return;

      const params = { page_location: siteUrl(page?.href ?? "/") };
      if (business.phones.some((phone) => phone.href === href)) {
        sendGAEvent("event", "click_to_call", params);
        if (link?.hasAttribute("data-catering-inquiry")) sendGAEvent("event", "catering_inquiry", params);
      } else if (href === business.directionsUrl) {
        sendGAEvent("event", "get_directions", params);
      } else if (href === business.social.instagram) {
        sendGAEvent("event", "instagram_click", params);
      }
    }

    window.addEventListener("click", trackLink, true);
    window.addEventListener("auxclick", trackLink, true);
    return () => {
      window.removeEventListener("click", trackLink, true);
      window.removeEventListener("auxclick", trackLink, true);
    };
  }, [enabled, page, preferenceKey]);

  function setPreference(choice: "allow" | "decline") {
    if (getPreference(preferenceKey) === "browser-opt-out") return;
    if (choice === "decline" && disableKey) window[disableKey] = true;
    inMemoryPreferences.set(preferenceKey, choice);
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      // The in-memory choice still applies to this tab when storage is unavailable.
    }
    window.dispatchEvent(new Event(preferenceEvent));
  }

  return (
    <>
      <details className="analytics-privacy">
        <summary>Analytics privacy</summary>
        <p>
          {gaId
            ? "With your permission, we use Google Analytics cookies to measure page visits and clicks for calls, directions, catering, and Instagram. You can change your choice here at any time."
            : "Google Analytics is paused. If it is activated, we’ll ask again before using cookies to measure page visits and clicks for calls, directions, catering, and Instagram."}{" "}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">How Google uses data</a>
        </p>
        <p role="status">
          {preference === "browser-opt-out" ? "Analytics is off because of your browser privacy preference."
            : !gaId && preference === "allow" ? "Preference saved for this release. Analytics is off."
            : enabled ? "Analytics is on." : "Analytics is off."}
        </p>
        {preference !== "browser-opt-out" && (
          <div className="analytics-privacy-actions">
            <button type="button" disabled={preference === "allow"} onClick={() => setPreference("allow")}>Allow analytics</button>
            <button type="button" disabled={preference === "decline"} onClick={() => setPreference("decline")}>Decline analytics</button>
          </div>
        )}
      </details>
      {enabled && gaId && <GoogleAnalytics gaId={gaId} />}
    </>
  );
}
