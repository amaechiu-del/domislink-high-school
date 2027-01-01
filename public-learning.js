(function () {
    const STORAGE_KEY = "domislink-lite-mode";

    function setLiteMode(enabled) {
        document.body.classList.toggle("lite-mode", enabled);
        localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
        const toggle = document.getElementById("lite-mode-toggle");
        if (toggle) { toggle.textContent = enabled ? "⚡ Lite Mode: On" : "⚡ Lite Mode"; toggle.setAttribute("aria-pressed", enabled ? "true" : "false"); }
    }

    function wireSubjectSearch() {
        const search = document.getElementById("subject-search");
        const list = document.getElementById("subject-list");
        if (!search || !list) return;
        search.addEventListener("input", () => {
            const query = search.value.trim().toLowerCase();
            for (const item of list.children) {
                const text = (item.textContent || "").toLowerCase();
                item.hidden = Boolean(query) && !text.includes(query);
            }
        });
    }

    function wireLiteMode() {
        const toggle = document.getElementById("lite-mode-toggle");
        if (!toggle) return;
        setLiteMode(localStorage.getItem(STORAGE_KEY) === "1");
        toggle.addEventListener("click", () => {
            setLiteMode(!document.body.classList.contains("lite-mode"));
        });
    }

    function init() {
        wireSubjectSearch();
        wireLiteMode();
        const status = document.getElementById("public-status");
        if (status) status.textContent = navigator.onLine ? "Online: learning content can refresh." : "Offline mode: cached lessons and quizzes remain available.";
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
