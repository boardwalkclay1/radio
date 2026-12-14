(function () {
    "use strict";

    const BASE = "https://skateradio.app";

    const container = document.getElementById(
        "boardwalk-radio-widget"
    );

    if (!container) return;

    // LOAD WIDGET CSS
    function loadCSS(path) {
        const href = BASE + path;

        if (document.querySelector(`link[href="${href}"]`)) {
            return;
        }

        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;

        document.head.appendChild(link);
    }

    // LOAD JAVASCRIPT
    function loadScript(path, module = false) {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");

            script.src = BASE + path;

            if (module) {
                script.type = "module";
            }

            script.onload = resolve;
            script.onerror = reject;

            document.body.appendChild(script);
        });
    }

    // CORRECT EXTERNAL IMAGE PATHS
    function fixImages() {
        container.querySelectorAll("img").forEach(img => {
            const src = img.getAttribute("src");

            if (src && src.startsWith("/")) {
                img.src = BASE + src;
            }
        });
    }

    // KEEP NAVIGATION ON RADIO WEBSITE
    function connectNavigation() {
        const pages = {
            ".bsr-support": "/pages/support.html",
            ".bsr-about": "/pages/about.html",
            ".bsr-radio": "/",
            ".bsr-large-two": "/pages/jukebox.html"
        };

        container.addEventListener("click", event => {
            for (const [selector, path] of Object.entries(pages)) {
                if (event.target.closest(selector)) {
                    event.preventDefault();
                    event.stopImmediatePropagation();

                    window.location.href = BASE + path;
                    return;
                }
            }
        }, true);
    }

    // INITIALIZE WIDGET
    async function init() {
        try {
            loadCSS("/css/radio-widget.css");
            loadCSS("/css/radio-menu.css");

            connectNavigation();

            const observer = new MutationObserver(fixImages);

            observer.observe(container, {
                childList: true,
                subtree: true
            });

            await loadScript("/js/radio-widget.js");

            fixImages();

            await loadScript("/js/radio-menu.js", true);

            console.log("Boardwalk Skate Radio Widget Loaded");

        } catch (error) {
            console.error("BSR Widget Loading Error:", error);
        }
    }

    init();

})();
