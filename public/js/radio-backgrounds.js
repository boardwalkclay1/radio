/*
==================================================
BOARDWALK SKATE RADIO
BACKGROUND VIDEO CONTROLLER

JSON SOURCES:
  /data/backgrounds.json
  /data/backgrounds2.json

- Mobile and desktop playback
- Continuous shuffled videos
- 3-second crossfade
- Two video layers
- Muted background audio
- Full Video mode
- Radio centered normally
- Mini radio bottom-right
- Click boombox to restore
==================================================
*/

class RadioBackgrounds {
    constructor() {
        if (window.radioBackgrounds) {
            return window.radioBackgrounds;
        }

        this.container = document.getElementById("bgCycle");

        if (!this.container) {
            console.warn("RadioBackgrounds: #bgCycle missing.");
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
        this.checkTimer = null;
        this.generation = 0;

        this.widget = null;
        this.visualButton = null;
        this.currentItem = null;
        this.lastPlayedSrc = null;

        this.onVisualToggle = () => this.toggleFullMode();

        this.onWidgetClick = event => {
            if (!this.fullMode) return;

            if (event.target.closest(
                "button, a, iframe, input"
            )) return;

            this.restoreRadio();
        };

        this.onVisibilityChange = () => {
            if (document.hidden || this.paused) return;

            const video = this.layers[this.activeIndex];

            if (video && video.paused && !this.transitioning) {
                this.tryPlay(video);
            }
        };

        this.onUserInteraction = () => {
            if (this.destroyed || this.paused) return;

            const video = this.layers[this.activeIndex];

            if (video && video.paused && !this.transitioning) {
                this.tryPlay(video);
            }
        };

        window.radioBackgrounds = this;
        this.init();
    }

    /* =====================================
       INITIALIZATION
    ===================================== */

    async init() {
        this.setupContainer();
        this.createLayers();
        this.installStyles();
        this.bindControls();

        await this.loadBackgrounds();

        if (this.destroyed || !this.videos.length) {
            console.warn("No background videos available.");
            return;
        }

        this.shuffleQueue();
        await this.startFirstVideo();
    }

    /* =====================================
       LOAD PLAYLISTS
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
                    "Playlist unavailable:",
                    this.sources[index],
                    result.reason
                );
                return;
            }

            const config = result.value;

            if (config?.enabled === false) return;

            const entries = Array.isArray(config)
                ? config
                : Array.isArray(config?.videos)
                    ? config.videos
                    : Array.isArray(config?.backgrounds)
                        ? config.backgrounds
                        : [];

            entries.forEach(entry => {
                const src = typeof entry === "string"
                    ? entry
                    : entry?.src;

                if (!src || typeof src !== "string") return;

                try {
                    const url = new URL(src, location.origin);

                    if (!["https:", "http:"].includes(url.protocol)) {
                        return;
                    }

                    combined.push({
                        src: url.href,
                        title: entry?.title ||
                            entry?.name ||
                            "Longboard Performance"
                    });
                } catch {
                    console.warn("Invalid video URL:", src);
                }
            });
        });

        const seen = new Set();

        this.videos = combined.filter(item => {
            if (seen.has(item.src)) return false;
            seen.add(item.src);
            return true;
        });

        console.log(
            `Boardwalk: ${this.videos.length} videos loaded.`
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
       VIDEO LAYERS
    ===================================== */

    createLayers() {
        for (let index = 0; index < 2; index++) {
            const video = document.createElement("video");

            video.className = "bsr-background-video";

            video.muted = true;
            video.defaultMuted = true;
            video.autoplay = true;
            video.loop = false;
            video.playsInline = true;
            video.preload = "metadata";
            video.controls = false;
            video.disablePictureInPicture = true;

            video.setAttribute("muted", "");
            video.setAttribute("autoplay", "");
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
                transition: "none",
                zIndex: String(index)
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
            this.queue.push(this.queue.shift());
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
       PREPARE VIDEO FOR MOBILE
    ===================================== */

    prepareVideo(video, item) {
        return new Promise((resolve, reject) => {
            let settled = false;

            const cleanup = () => {
                clearTimeout(timeout);
                video.removeEventListener("loadedmetadata", ready);
                video.removeEventListener("canplay", ready);
                video.removeEventListener("error", failed);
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
                reject(new Error(
                    `Video unavailable: ${item.src}`
                ));
            };

            const timeout = setTimeout(failed, 45000);

            video.addEventListener("loadedmetadata", ready);
            video.addEventListener("canplay", ready);
            video.addEventListener("error", failed);

            video.pause();
            video.muted = true;
            video.style.transition = "none";
            video.style.opacity = "0";

            video.src = item.src;
            video.load();

            if (video.readyState >= 1) ready();
        });
    }

    /* =====================================
       SAFE PLAYBACK
    ===================================== */

    async tryPlay(video) {
        if (this.destroyed || this.paused) return false;

        try {
            video.muted = true;
            await video.play();
            return true;
        } catch (error) {
            console.warn("Playback waiting for interaction:", error);
            return false;
        }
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

                this.activeIndex = 0;
                this.currentItem = item;
                this.lastPlayedSrc = item.src;

                video.style.opacity = "1";

                const playing = await this.tryPlay(video);

                if (!playing) {
                    console.log(
                        "Tap the page to start background visuals."
                    );
                }

                return;
            } catch (error) {
                console.warn(error.message);
            }
        }
    }

    /* =====================================
       THREE-SECOND TRANSITION
    ===================================== */

    checkVideoEnd() {
        if (
            this.destroyed ||
            this.paused ||
            this.transitioning
        ) return;

        const current = this.layers[this.activeIndex];

        if (
            !current ||
            !Number.isFinite(current.duration) ||
            current.duration <= 0
        ) return;

        const remaining =
            current.duration - current.currentTime;

        if (remaining <= 3 && remaining > 0) {
            this.next(false);
        }
    }

    /* =====================================
       NEXT VIDEO
    ===================================== */

    async next(immediate = false) {
        if (
            this.destroyed ||
            this.paused ||
            this.transitioning ||
            !this.videos.length
        ) return;

        this.transitioning = true;

        clearTimeout(this.transitionTimer);
        clearTimeout(this.retryTimer);

        const generation = ++this.generation;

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

                if (
                    this.destroyed ||
                    generation !== this.generation
                ) return;

                ready = await this.tryPlay(incoming);

                if (ready) break;
            } catch (error) {
                console.warn(error.message);
            }
        }

        if (!ready) {
            this.transitioning = false;

            this.retryTimer = setTimeout(() => {
                if (!this.destroyed && !this.paused) {
                    this.next(true);
                }
            }, 3000);

            return;
        }

        const fadeTime = immediate ? 350 : this.fadeDuration;

        incoming.style.zIndex = "2";
        outgoing.style.zIndex = "1";

        incoming.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        outgoing.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        void incoming.offsetWidth;

        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";

        this.transitionTimer = setTimeout(() => {
            if (
                this.destroyed ||
                generation !== this.generation
            ) return;

            outgoing.pause();
            outgoing.removeAttribute("src");
            outgoing.load();

            outgoing.style.opacity = "0";
            outgoing.style.transition = "none";

            this.activeIndex = incomingIndex;
            this.currentItem = item;
            this.lastPlayedSrc = item.src;
            this.transitioning = false;

            console.log("Now showing:", item.title);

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

        this.layers.forEach(video => video.pause());
    }

    resume() {
        if (this.destroyed) return;

        this.paused = false;

        const current = this.layers[this.activeIndex];

        if (current && !this.transitioning) {
            this.tryPlay(current);
        }
    }

    /* =====================================
       VISUAL MODE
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

        document.addEventListener(
            "pointerdown",
            this.onUserInteraction
        );

        document.addEventListener(
            "touchstart",
            this.onUserInteraction,
            { passive: true }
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
                detail: { fullVideo: this.fullMode }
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

        this.visualButton.textContent = this.fullMode
            ? "SHOW RADIO"
            : "FULL VIDEO";

        this.visualButton.setAttribute(
            "aria-pressed",
            String(this.fullMode)
        );
    }

    /* =====================================
       STYLES
    ===================================== */

    installStyles() {
        if (
            document.getElementById(
                "radio-background-controller-styles"
            )
        ) return;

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
        this.generation++;

        clearTimeout(this.transitionTimer);
        clearTimeout(this.retryTimer);
        clearTimeout(this.checkTimer);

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

        document.removeEventListener(
            "pointerdown",
            this.onUserInteraction
        );

        document.removeEventListener(
            "touchstart",
            this.onUserInteraction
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
