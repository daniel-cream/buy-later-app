(function () {
  const root = document.getElementById("buy-later-root");
  if (!root) return;

  const proxyUrl = root.dataset.proxyUrl;
  const isLoggedIn = root.dataset.loggedIn === "true";

  if (!isLoggedIn) return;

  async function initBuyLaterList() {
    const res = await fetch(proxyUrl);
    if (!res.ok) return;

    const data = await res.json();

    if (!data.exists) {
      await fetch(proxyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [] }),
      });
    }
  }

  initBuyLaterList();
})();
