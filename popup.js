const listEl   = document.getElementById("list");
const countEl  = document.getElementById("count");
const clearBtn = document.getElementById("clear-all");

function render(blacklist) {
  countEl.textContent = blacklist.length;
  clearBtn.disabled   = blacklist.length === 0;

  if (!blacklist.length) {
    listEl.innerHTML = `<p class="empty">No images blacklisted yet.<br>Right-click any image → <strong>Blacklist this image</strong>.</p>`;
    return;
  }

  listEl.innerHTML = "";
  blacklist.forEach(entry => {
    const row = document.createElement("div");
    row.className = "entry";

    const thumb = document.createElement("img");
    thumb.className = "entry-thumb";
    thumb.src = entry.originalUrl;
    thumb.alt = "";
    thumb.onerror = () => { thumb.style.opacity = "0.2"; };

    const label = document.createElement("span");
    label.className = "entry-url";
    // Show "domain — filename" for clarity
    label.textContent = `${entry.domain} — ${entry.filename}`;
    label.title = entry.originalUrl;

    const btn = document.createElement("button");
    btn.className = "remove-btn";
    btn.textContent = "✕";
    btn.title = "Remove from blacklist";
    btn.addEventListener("click", () => removeEntry(entry));

    row.append(thumb, label, btn);
    listEl.append(row);
  });
}

browser.storage.local.get("blacklist", ({ blacklist = [] }) => render(blacklist));

function removeEntry(entry) {
  browser.runtime.sendMessage({ type: "REMOVE_ENTRY", entry });
  browser.storage.local.get("blacklist", ({ blacklist = [] }) => {
    blacklist = blacklist.filter(b => !(b.domain === entry.domain && b.filename === entry.filename));
    browser.storage.local.set({ blacklist }, () => render(blacklist));
  });
}

clearBtn.addEventListener("click", () => {
  browser.storage.local.set({ blacklist: [] }, () => render([]));
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.blacklist) render(changes.blacklist.newValue || []);
});
