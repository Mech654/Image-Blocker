// ── On page load: hide every blacklisted image already in the DOM ─────────────
(function init() {
  browser.storage.local.get("blacklist", ({ blacklist = [] }) => {
    if (!blacklist.length) return;
    hideMatching(blacklist);
    observeNewImages(blacklist);
  });
})();

// ── Listen for real-time "hide this one now" from background ──────────────────
browser.runtime.onMessage.addListener((msg) => {
  if (msg.type === "HIDE_IMAGE") {
    hideMatching([msg.entry]);
  }
});

// ── Core helpers ──────────────────────────────────────────────────────────────

function hideMatching(blacklist) {
  document.querySelectorAll("img").forEach(img => {
    if (shouldBlock(img.src, blacklist) || shouldBlock(img.currentSrc, blacklist)) {
      block(img);
    }
  });

  document.querySelectorAll("source").forEach(src => {
    const srcset = src.getAttribute("srcset") || "";
    if (srcsetContainsBlocked(srcset, blacklist)) {
      const picture = src.closest("picture");
      if (picture) block(picture);
    }
  });
}

function shouldBlock(url, blacklist) {
  if (!url) return false;
  try {
    const u = new URL(url, location.href);
    const domain = rootDomain(u.hostname);
    const filename = u.pathname.split("/").filter(Boolean).pop() || "";
    return blacklist.some(b => b.domain === domain && b.filename === filename);
  } catch {
    return false;
  }
}

function srcsetContainsBlocked(srcset, blacklist) {
  return srcset.split(",").some(part => {
    const url = part.trim().split(/\s+/)[0];
    return shouldBlock(url, blacklist);
  });
}

function block(el) {
  el.style.setProperty("display", "none", "important");
  el.setAttribute("data-blacklisted", "true");
}

function rootDomain(hostname) {
  const parts = hostname.split(".");
  return parts.length > 2 ? parts.slice(-2).join(".") : hostname;
}

// ── Watch for dynamically added images ────────────────────────────────────────
function observeNewImages(blacklist) {
  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.tagName === "IMG") {
          if (shouldBlock(node.src, blacklist) || shouldBlock(node.currentSrc, blacklist)) {
            block(node);
          }
        }
        node.querySelectorAll?.("img").forEach(img => {
          if (shouldBlock(img.src, blacklist) || shouldBlock(img.currentSrc, blacklist)) {
            block(img);
          }
        });
      }
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
}
