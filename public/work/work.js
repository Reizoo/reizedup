import { showToast } from "/js/toast.js";

// Buttons with data-copy put the text on the clipboard (the Discord username).
for (const btn of document.querySelectorAll("[data-copy]")) {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
      showToast(`copied: ${text}`);
    } catch {
      showToast(`discord: ${text}`);
    }
  });
}
