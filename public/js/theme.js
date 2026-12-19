(() => {
    const root = document.documentElement;
    let saved;
    try { saved = localStorage.getItem("theme"); } catch {}
    root.dataset.theme = saved || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.querySelector("#theme-toggle");
        const paint = () => {
            const dark = root.dataset.theme === "dark";
            button.innerHTML = `<i class="fas fa-${dark ? "sun" : "moon"}"></i>`;
            button.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
        };
        button.addEventListener("click", () => {
            root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
            try { localStorage.setItem("theme", root.dataset.theme); } catch {}
            paint();
        });
        paint();
    });
})();
