/*
==================================================
BOARDWALK SKATE RADIO
BACKGROUND VIDEO SYSTEM

JSON:
  /data/backgrounds.json
  /data/backgrounds2.json

FEATURES:
  - Both longboard video collections
  - Continuous shuffled playback
  - 3-second crossfade before video ends
  - Two overlapping video layers
  - Muted videos
  - Full Video mode
  - Centered radio in normal mode
  - Mini radio bottom-right in Full Video mode
  - Click boombox body to restore
  - Live365 audio remains independent
==================================================
*/

class RadioBackgrounds {
    constructor() {
        if (window.radioBackgrounds) {
            return window.radioBackgrounds;
        }

        this.container = document.getElementById("bgCycle");

        if (!this.container) {
            console.warn(
                "RadioBackgrounds: #bgCycle not found."
            );
            return;
        }

        this.sources = [
            "/data/backgrounds.json",
            "/data/backgrounds2.json"
        ];

        this.videos = [];
        this.queue = [];
        this.queueIndex = 0;

        this.layers = [];
        this.activeIndex = 0;

        this.fadeDuration = 3000;
        this.transitioning = false;
        this.destroyed = false;
        this.paused = false;
        this.fullMode = false;

        this.transitionTimer = null;
        this.retryTimer = null;

        this.widget = null;
        this.visualButton = null;

        this.currentItem = null;
        this.lastPlayedSrc = null;

        this.onVisualToggle = () => this.toggleFullMode();
        this.onWidgetClick = event => {
            if (!this.fullMode) return;

            if (
                event.target.closest(
                    "button, a, iframe, input"
                )
            ) {
                return;
            }

            this.restoreRadio();
        };

        this.onVisibilityChange = () => {
            if (document.hidden || this.paused) return;

            const video = this.layers[this.activeIndex];

            if (video && video.paused && !this.transitioning) {
                video.play().catch(() => {});
            }
        };

        window.radioBackgrounds = this;

        this.init();
    }

    /* =====================================
       INITIALIZE
    ===================================== */

    async init() {
        this.setupContainer();
        this.createLayers();
        this.installStyles();
        this.bindControls();

        await this.loadBackgrounds();

        if (this.destroyed || !this.videos.length) {
            console.warn(
                "RadioBackgrounds: No playable videos loaded."
            );
            return;
        }

        this.shuffleQueue();
        await this.startFirstVideo();
    }

    /* =====================================
       LOAD BOTH JSON COLLECTIONS
    ===================================== */

    async loadBackgrounds() {
        const results = await Promise.allSettled(
            this.sources.map(async source => {
                const response = await fetch(source, {
                    cache: "no-store"
                });

                if (!response.ok) {
                    throw new Error(
                        `${source}: HTTP ${response.status}`
                    );
                }

                return response.json();
            })
        );

        const combined = [];

        results.forEach((result, index) => {
            if (result.status !== "fulfilled") {
                console.warn(
                    "Background JSON failed:",
                    this.sources[index],
                    result.reason
                );
                return;
            }

            const config = result.value;

            if (config.enabled === false) return;

            const entries = Array.isArray(config)
                ? config
                : Array.isArray(config.videos)
                    ? config.videos
                    : Array.isArray(config.backgrounds)
                        ? config.backgrounds
                        : [];

            entries.forEach(entry => {
                const src = typeof entry === "string"
                    ? entry
                    : entry?.src;

                if (
                    typeof src !== "string" ||
                    !src.trim()
                ) {
                    return;
                }

                let url;

                try {
                    url = new URL(src, window.location.origin);

                    if (
                        url.protocol !== "https:" &&
                        url.protocol !== "http:"
                    ) {
                        return;
                    }
                } catch {
                    return;
                }

                combined.push({
                    src: url.href,
                    title: typeof entry === "object"
                        ? entry.title || entry.name || "Longboard Performance"
                        : "Longboard Performance"
                });
            });
        });

        const seen = new Set();

        this.videos = combined.filter(item => {
            if (seen.has(item.src)) return false;

            seen.add(item.src);
            return true;
        });

        console.log(
            `Boardwalk Radio: ${this.videos.length} background videos loaded.`
        );
    }

    /* =====================================
       CONTAINER
    ===================================== */

    setupContainer() {
        Object.assign(this.container.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            pointerEvents: "none",
            backgroundColor: "#080e18",
            zIndex: "0"
        });

        this.container.replaceChildren();
    }

    /* =====================================
       TWO VIDEO LAYERS
    ===================================== */

    createLayers() {
        for (let index = 0; index < 2; index++) {
            const video = document.createElement("video");

            video.className = "bsr-background-video";

            video.muted = true;
            video.defaultMuted = true;
            video.autoplay = false;
            video.loop = false;
            video.playsInline = true;
            video.preload = "auto";
            video.controls = false;
            video.disablePictureInPicture = true;

            video.setAttribute("muted", "");
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");
            video.setAttribute("aria-hidden", "true");

            Object.assign(video.style, {
                position: "absolute",
                inset: "0",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                opacity: "0",
                pointerEvents: "none",
                transition: "none"
            });

            video.addEventListener("timeupdate", () => {
                if (
                    index === this.activeIndex &&
                    !this.transitioning
                ) {
                    this.checkVideoEnd();
                }
            });

            video.addEventListener("ended", () => {
                if (
                    index === this.activeIndex &&
                    !this.transitioning
                ) {
                    this.next(true);
                }
            });

            video.addEventListener("error", () => {
                if (
                    index === this.activeIndex &&
                    !this.transitioning
                ) {
                    this.next(true);
                }
            });

            this.container.appendChild(video);
            this.layers.push(video);
        }
    }

    /* =====================================
       SHUFFLE
    ===================================== */

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [array[i], array[j]] = [
                array[j], array[i]
            ];
        }
    }

    shuffleQueue() {
        this.queue = [...this.videos];

        this.shuffleArray(this.queue);

        if (
            this.queue.length > 1 &&
            this.queue[0].src === this.lastPlayedSrc
        ) {
            const first = this.queue.shift();
            this.queue.push(first);
        }

        this.queueIndex = 0;
    }

    getNextVideo() {
        if (!this.queue.length) return null;

        if (this.queueIndex >= this.queue.length) {
            this.shuffleQueue();
        }

        return this.queue[this.queueIndex++];
    }

    /* =====================================
       VIDEO PREPARATION
    ===================================== */

    prepareVideo(video, item) {
        return new Promise((resolve, reject) => {
            let settled = false;

            const cleanup = () => {
                clearTimeout(timeout);

                video.removeEventListener(
                    "loadeddata", ready
                );

                video.removeEventListener(
                    "error", failed
                );
            };

            const ready = () => {
                if (settled) return;
                settled = true;
                cleanup();
                resolve();
            };

            const failed = () => {
                if (settled) return;
                settled = true;
                cleanup();
                reject(
                    new Error(`Video failed: ${item.src}`)
                );
            };

            const timeout = setTimeout(
                failed,
                20000
            );

            video.addEventListener(
                "loadeddata",
                ready
            );

            video.addEventListener(
                "error",
                failed
            );

            video.pause();
            video.muted = true;
            video.style.transition = "none";
            video.style.opacity = "0";

            video.src = item.src;
            video.load();
        });
    }

    /* =====================================
       FIRST VIDEO
    ===================================== */

    async startFirstVideo() {
        const video = this.layers[0];

        for (let attempt = 0; attempt < this.videos.length; attempt++) {
            const item = this.getNextVideo();

            try {
                await this.prepareVideo(video, item);

                if (this.destroyed) return;

                this.currentItem = item;
                this.lastPlayedSrc = item.src;
                this.activeIndex = 0;

                await video.play();

                video.style.opacity = "1";

                console.log(
                    "Now showing:", item.title
                );

                return;

            } catch (error) {
                console.warn(error.message);
            }
        }

        console.error(
            "RadioBackgrounds: Unable to start any video."
        );
    }

    /* =====================================
       CHECK FOR 3 SECONDS REMAINING
    ===================================== */

    checkVideoEnd() {
        if (
            this.destroyed ||
            this.paused ||
            this.transitioning
        ) {
            return;
        }

        const current = this.layers[this.activeIndex];

        if (
            !current ||
            !Number.isFinite(current.duration) ||
            current.duration <= 0
        ) {
            return;
        }

        const remaining =
            current.duration - current.currentTime;

        if (
            remaining <= 3 &&
            remaining > 0
        ) {
            this.next(false);
        }
    }

    /* =====================================
       CROSSFADE TO NEXT VIDEO
    ===================================== */

    async next(immediate = false) {
        if (
            this.destroyed ||
            this.paused ||
            this.transitioning ||
            !this.videos.length
        ) {
            return;
        }

        this.transitioning = true;

        clearTimeout(this.transitionTimer);

        const outgoingIndex = this.activeIndex;
        const incomingIndex = 1 - outgoingIndex;

        const outgoing = this.layers[outgoingIndex];
        const incoming = this.layers[incomingIndex];

        let item = null;
        let ready = false;

        for (let attempt = 0; attempt < this.videos.length; attempt++) {
            item = this.getNextVideo();

            try {
                await this.prepareVideo(incoming, item);

                if (this.destroyed) return;

                await incoming.play();

                ready = true;
                break;

            } catch (error) {
                console.warn(
                    "Unable to play incoming video:",
                    error
                );
            }
        }

        if (!ready) {
            this.transitioning = false;

            if (outgoing.ended) {
                this.retryTimer = setTimeout(
                    () => this.next(true),
                    2000
                );
            }

            return;
        }

        const fadeTime = immediate
            ? 350
            : this.fadeDuration;

        incoming.style.zIndex = "2";
        outgoing.style.zIndex = "1";

        incoming.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        outgoing.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        // Apply the initial styles before fading.

        void incoming.offsetWidth;

        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";

        this.transitionTimer = setTimeout(() => {
            outgoing.pause();
            outgoing.removeAttribute("src");
            outgoing.load();

            outgoing.style.transition = "none";
            outgoing.style.opacity = "0";

            this.activeIndex = incomingIndex;

            this.currentItem = item;
            this.lastPlayedSrc = item.src;

            this.transitioning = false;

            console.log(
                "Now showing:", item.title
            );

            if (incoming.ended) {
                this.next(true);
            }

        }, fadeTime);
    }

    /* =====================================
       PAUSE / RESUME
    ===================================== */

    pause() {
        this.paused = true;

        this.layers.forEach(video => {
            video.pause();
        });
    }

    resume() {
        if (this.destroyed) return;

        this.paused = false;

        const current = this.layers[this.activeIndex];

        if (current && !this.transitioning) {
            current.play().catch(error => {
                console.warn(
                    "Background resume failed:",
                    error
                );
            });
        }
    }

    /* =====================================
       FULL VIDEO MODE
    ===================================== */

    bindControls() {
        this.widget = document.getElementById(
            "boardwalk-radio-widget"
        );

        if (this.widget) {
            this.widget.addEventListener(
                "click",
                this.onWidgetClick
            );

            this.createVisualButton();
        }

        window.addEventListener(
            "radio:toggle-visuals",
            this.onVisualToggle
        );

        document.addEventListener(
            "visibilitychange",
            this.onVisibilityChange
        );
    }

    createVisualButton() {
        if (!this.widget) return;

        let button = this.widget.querySelector(
            ".bsr-visuals-toggle"
        );

        if (!button) {
            button = document.createElement("button");

            button.type = "button";
            button.className = "bsr-visuals-toggle";

            this.widget.appendChild(button);
        }

        this.visualButton = button;

        this.updateVisualButton();

        button.addEventListener("click", event => {
            event.stopPropagation();
            this.toggleFullMode();
        });
    }

    toggleFullMode() {
        if (this.destroyed) return;

        this.fullMode = !this.fullMode;

        document.body.classList.toggle(
            "bsr-full-video-mode",
            this.fullMode
        );

        this.widget?.classList.toggle(
            "bsr-widget-mini",
            this.fullMode
        );

        this.updateVisualButton();

        window.dispatchEvent(
            new CustomEvent("radio:visual-mode", {
                detail: {
                    fullVideo: this.fullMode
                }
            })
        );
    }

    restoreRadio() {
        if (this.fullMode) {
            this.toggleFullMode();
        }
    }

    updateVisualButton() {
        if (!this.visualButton) return;

        this.visualButton.textContent =
            this.fullMode
                ? "SHOW RADIO"
                : "FULL VIDEO";

        this.visualButton.setAttribute(
            "aria-pressed",
            String(this.fullMode)
        );
    }

    /* =====================================
       ADDITIONAL STYLES
    ===================================== */

    installStyles() {
        if (
            document.getElementById(
                "radio-background-controller-styles"
            )
        ) {
            return;
        }

        const style = document.createElement("style");

        style.id = "radio-background-controller-styles";

        style.textContent = `
            #bgCycle {
                position: fixed;
                inset: 0;
                overflow: hidden;
                pointer-events: none;
                background: #080e18;
            }

            #bgCycle .bsr-background-video {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center;
                pointer-events: none;
            }

            #boardwalk-radio-widget {
                margin-left: auto;
                margin-right: auto;
            }

            body.bsr-full-video-mode #bgCycle {
                z-index: 50 !important;
            }

            body.bsr-full-video-mode #boardwalk-radio-widget {
                position: fixed !important;
                right: 18px !important;
                bottom: 18px !important;
                left: auto !important;
                top: auto !important;
                width: min(280px, 42vw) !important;
                z-index: 9999 !important;
                margin: 0 !important;
            }

            @media (max-width: 600px) {
                body.bsr-full-video-mode #boardwalk-radio-widget {
                    width: min(190px, 48vw) !important;
                    right: 10px !important;
                    bottom: 10px !important;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* =====================================
       CLEANUP
    ===================================== */

    destroy() {
        this.destroyed = true;

        clearTimeout(this.transitionTimer);
        clearTimeout(this.retryTimer);

        this.layers.forEach(video => {
            video.pause();
            video.removeAttribute("src");
            video.load();
        });

        this.container?.replaceChildren();

        this.visualButton?.remove();

        this.widget?.removeEventListener(
            "click",
            this.onWidgetClick
        );

        window.removeEventListener(
            "radio:toggle-visuals",
            this.onVisualToggle
        );

        document.removeEventListener(
            "visibilitychange",
            this.onVisibilityChange
        );

        document.body.classList.remove(
            "bsr-full-video-mode"
        );

        this.widget?.classList.remove(
            "bsr-widget-mini"
        );

        if (window.radioBackgrounds === this) {
            delete window.radioBackgrounds;
        }
    }
}

/* =====================================
   INITIALIZE
===================================== */

function initializeRadioBackgrounds() {
    if (!window.radioBackgrounds) {
        new RadioBackgrounds();
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeRadioBackgrounds,
        { once: true }
    );
} else {
    initializeRadioBackgrounds();
}

export default RadioBackgrounds;
