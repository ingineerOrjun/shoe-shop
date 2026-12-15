// Paths for the site. The prototype used hash keys ("shop-men", "p-volt"); these helpers map between them.
import { useEffect } from "react";

export const HOME_SECTIONS = ["story", "visit", "latest", "categories"];

// Old hash key -> real path
export function toPath(key) {
  if (!key || key === "home") return "/";
  if (key === "shop") return "/shop";
  if (key.startsWith("shop-")) return "/shop/" + key.slice(5);
  if (key.startsWith("p-")) return "/product/" + key.slice(2);
  if (key === "finder") return "/finder";
  if (key === "admin") return "/admin";
  if (HOME_SECTIONS.includes(key)) return "/#" + key;
  return "/";
}

// Current location -> old-style key, used for aria-current and section scrolling
export function routeKey({ pathname, hash }) {
  const parts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (!parts.length) {
    const h = decodeURIComponent(hash.slice(1));
    return HOME_SECTIONS.includes(h) ? h : "home";
  }
  if (parts[0] === "shop") return parts[1] ? "shop-" + parts[1] : "shop";
  if (parts[0] === "product" && parts[1]) return "p-" + parts[1];
  return parts.join("/");
}

// Links shared from the prototype (/#shop-men, /#p-volt, /#finder) -> new path, or null
export function legacyPath({ pathname, hash }) {
  if (pathname !== "/" || !hash) return null;
  const key = decodeURIComponent(hash.slice(1));
  if (key === "home") return "/";
  if (key === "shop" || key.startsWith("shop-") || key.startsWith("p-") || key === "finder") return toPath(key);
  return null;
}

// Send clicks on same-site <a href> links through the router, so plain links stay crawlable
export function useLinkInterceptor(navigate) {
  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);
}
