// ── Context menu ──────────────────────────────────────────────────────────────
browser.contextMenus.create({
  id: "blacklist-image",
  title: "🚫 Blacklist this image",
  contexts: ["image"]
});

browser.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "blacklist-image") return;

  const entry = makeEntry(info.srcUrl);
  if (!entry) return;

  browser.storage.local.get("blacklist", ({ blacklist = [] }) => {
    const alreadyBlocked = blacklist.some(b => b.domain === entry.domain && b.filename === entry.filename);
    if (alreadyBlocked) return;

    blacklist.push(entry);
    browser.storage.local.set({ blacklist }, () => {
      browser.tabs.sendMessage(tab.id, { type: "HIDE_IMAGE", entry });
    });
  });
});

// ── Listen for messages from popup (remove entry) ─────────────────────────────
browser.runtime.onMessage.addListener((msg) => {
  if (msg.type === "REMOVE_ENTRY") {
    browser.storage.local.get("blacklist", ({ blacklist = [] }) => {
      blacklist = blacklist.filter(b => !(b.domain === msg.entry.domain && b.filename === msg.entry.filename));
      browser.storage.local.set({ blacklist });
    });
  }
});

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Extract { domain, filename, originalUrl } from a URL.
 * filename = last path segment, no query string, no extension numbers.
 * e.g. https://images.example.com/novel_328_490/cool-image.jpg
 *   -> { domain: "example.com", filename: "cool-image.jpg" }
 */
function makeEntry(raw) {
  try {
    const u = new URL(raw);
    // Use the root domain (strip leading "images.", "cdn.", "www.", etc.)
    const domain = rootDomain(u.hostname);
    // Last path segment, no query/hash
    const filename = u.pathname.split("/").filter(Boolean).pop() || "";
    if (!filename) return null;
    return { domain, filename, originalUrl: raw };
  } catch {
    return null;
  }
}

function rootDomain(hostname) {
  // e.g. "images.novelarrow.com" -> "novelarrow.com"
  const parts = hostname.split(".");
  return parts.length > 2 ? parts.slice(-2).join(".") : hostname;
}
