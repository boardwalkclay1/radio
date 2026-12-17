/* ============================================
   BOARDWALK SKATE RADIO
   BACKGROUND VIDEO CONTROLLER
============================================ */

class RadioBackgrounds {
    constructor() {
        if (window.radioBackgrounds) {
            return window.radioBackgrounds;
        }

        this.container = document.getElementById("bgCycle");

        if (!this.container) {
            console.error("RadioBackgrounds: #bgCycle missing.");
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

        this.widget = null;
        this.visualButton = null;

        this.currentItem = null;
        this.lastPlayedSrc = null;

        this.fadeTimer = null;
        this.retryTimer = null;
        this.monitorTimer = null;

        this.transitionToken = 0;
        this.failedVideos = new Set();

        this.onVisualToggle = () => this.toggleFullMode();

        this.onWidgetClick = event => {
            if (!this.fullMode) return;

            if (event.target.closest(
                "button, a, iframe, input"
            )) {
                return;
            }

            this.restoreRadio();
        };

        this.onUserInteraction = () => {
            if (this.destroyed || this.paused) return;

            const video = this.layers[this.activeIndex];

            if (video && video.paused && !this.transitioning) {
                this.tryPlay(video);
            }
        };

        this.onVisibilityChange = () => {
            if (document.hidden || this.paused) return;

            const video = this.layers[this.activeIndex];

            if (video && video.paused && !this.transitioning) {
                this.tryPlay(video);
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
        this.bindControls();

        await this.loadBackgrounds();

        if (this.destroyed) return;

        if (!this.videos.length) {
            console.error(
                "RadioBackgrounds: No videos found in JSON files."
            );
            return;
        }

        this.shuffleQueue();
        await this.startFirstVideo();
    }

    /* =====================================
       LOAD BOTH PLAYLISTS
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
                console.error(
                    "Playlist failed:",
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

                if (typeof src !== "string" || !src.trim()) {
                    return;
                }

                try {
                    const url = new URL(src, location.origin);

                    if (
                        url.protocol !== "https:" &&
                        url.protocol !== "http:"
                    ) {
                        return;
                    }

                    combined.push({
                        src: url.href,
                        title: typeof entry === "object"
                            ? entry.title ||
                              entry.name ||
                              "Longboard Performance"
                            : "Longboard Performance"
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
       EXISTING BACKGROUND CONTAINER
    ===================================== */

    setupContainer() {
        this.container.replaceChildren();

        Object.assign(this.container.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            pointerEvents: "none",
            backgroundColor: "#08141d",
            zIndex: "0"
        });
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
                zIndex: String(index + 1)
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
                    if (this.currentItem) {
                        this.failedVideos.add(
                            this.currentItem.src
                        );
                    }

                    this.next(true);
                }
            });

            this.container.appendChild(video);
            this.layers.push(video);
        }
    }

    /* =====================================
       SHUFFLE PLAYLIST
    ===================================== */

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(
                Math.random() * (i + 1)
            );

            [array[i], array[j]] = [
                array[j], array[i]
            ];
        }
    }

    shuffleQueue() {
        this.queue = this.videos.filter(
            item => !this.failedVideos.has(item.src)
        );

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
        if (this.queueIndex >= this.queue.length) {
            this.shuffleQueue();
        }

        if (!this.queue.length) return null;

        return this.queue[this.queueIndex++];
    }

    /* =====================================
       PREPARE VIDEO
       MOBILE COMPATIBLE
    ===================================== */

    prepareVideo(video, item) {
        return new Promise((resolve, reject) => {
            let settled = false;

            const cleanup = () => {
                clearTimeout(timeout);

                video.removeEventListener(
                    "loadedmetadata",
                    ready
                );

                video.removeEventListener(
                    "canplay",
                    ready
                );

                video.removeEventListener(
                    "error",
                    failed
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
                    new Error(
                        `Video failed: ${item.src}`
                    )
                );
            };

            const timeout = setTimeout(
                failed,
                45000
            );

            video.addEventListener(
                "loadedmetadata",
                ready
            );

            video.addEventListener(
                "canplay",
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

            if (video.readyState >= 1) {
                ready();
            }
        });
    }

    /* =====================================
       SAFE PLAYBACK
    ===================================== */

    async tryPlay(video) {
        if (this.destroyed || this.paused) {
            return false;
        }

        try {
            video.muted = true;
            await video.play();
            return true;

        } catch (error) {
            console.warn(
                "Background playback waiting:",
                error
            );

            return false;
        }
    }

    /* =====================================
       FIRST VIDEO
    ===================================== */

    async startFirstVideo() {
        const video = this.layers[0];

        for (
            let attempt = 0;
            attempt < this.videos.length;
            attempt++
        ) {
            const item = this.getNextVideo();

            if (!item) break;

            try {
                await this.prepareVideo(video, item);

                if (this.destroyed) return;

                this.activeIndex = 0;
                this.currentItem = item;
                this.lastPlayedSrc = item.src;

                video.style.opacity = "1";

                const started = await this.tryPlay(video);

                if (started) {
                    console.log(
                        "Now showing:",
                        item.title
                    );

                    this.startMonitor();
                }

                return;

            } catch (error) {
                console.warn(error.message);
                this.failedVideos.add(item.src);
            }
        }

        console.error(
            "Unable to start any background video."
        );
    }

    /* =====================================
       VIDEO MONITOR
    ===================================== */

    startMonitor() {
        clearInterval(this.monitorTimer);

        this.monitorTimer = setInterval(() => {
            if (
                this.destroyed ||
                this.paused ||
                this.transitioning
            ) {
                return;
            }

            this.checkVideoEnd();

        }, 250);
    }

    checkVideoEnd() {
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

        if (remaining <= 3 && remaining > 0) {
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
            this.transitioning
        ) {
            return;
        }

        this.transitioning = true;

        clearTimeout(this.fadeTimer);
        clearTimeout(this.retryTimer);

        const token = ++this.transitionToken;

        const outgoingIndex = this.activeIndex;
        const incomingIndex = 1 - outgoingIndex;

        const outgoing = this.layers[outgoingIndex];
        const incoming = this.layers[incomingIndex];

        let item = null;
        let ready = false;

        for (
            let attempt = 0;
            attempt < this.videos.length;
            attempt++
        ) {
            item = this.getNextVideo();

            if (!item) break;

            try {
                await this.prepareVideo(incoming, item);

                if (
                    this.destroyed ||
                    token !== this.transitionToken
                ) {
                    return;
                }

                ready = await this.tryPlay(incoming);

                if (ready) break;

            } catch (error) {
                console.warn(error.message);
                this.failedVideos.add(item.src);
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

        const fadeTime = immediate
            ? 350
            : this.fadeDuration;

        incoming.style.zIndex = "3";
        outgoing.style.zIndex = "2";

        incoming.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        outgoing.style.transition =
            `opacity ${fadeTime}ms ease-in-out`;

        void incoming.offsetWidth;

        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";

        this.fadeTimer = setTimeout(() => {
            if (
                this.destroyed ||
                token !== this.transitionToken
            ) {
                return;
            }

            outgoing.pause();
            outgoing.removeAttribute("src");
            outgoing.load();

            outgoing.style.opacity = "0";
            outgoing.style.transition = "none";

            this.activeIndex = incomingIndex;
            this.currentItem = item;
            this.lastPlayedSrc = item.src;

            this.transitioning = false;

            console.log(
                "Now showing:",
                item.title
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
            this.tryPlay(current).then(started => {
                if (started) {
                    this.startMonitor();
                }
            });
        }
    }

    /* =====================================
       VISUALS BUTTON
       INSIDE BOOMBOX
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
            "pointerdown",
            this.onUserInteraction
        );

        document.addEventListener(
            "touchstart",
            this.onUserInteraction,
            { passive: true }
        );

        document.addEventListener(
            "visibilitychange",
            this.onVisibilityChange
        );
    }

    createVisualButton() {
        if (!this.widget) return;

        const boombox = this.widget.querySelector(
            ".bsr-widget"
        );

        if (!boombox) {
            // Widget may initialize after backgrounds.
            window.addEventListener(
                "load",
                () => this.createVisualButton(),
                { once: true }
            );
            return;
        }

        let button = boombox.querySelector(
            ".bsr-visuals-toggle"
        );

        if (!button) {
            button = document.createElement("button");

            button.type = "button";
            button.className =
                "bsr-button bsr-visuals-toggle";

            boombox.appendChild(button);
        }

        this.visualButton = button;

        this.updateVisualButton();

        button.addEventListener("click", event => {
            event.stopPropagation();
            this.toggleFullMode();
        });
    }

    /* =====================================
       FULL VIDEO MODE
    ===================================== */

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

        this.visualButton.setAttribute(
            "aria-pressed",
            String(this.fullMode)
        );

        this.visualButton.setAttribute(
            "aria-label",
            this.fullMode
                ? "Restore Radio"
                : "Watch Full Video"
        );

        this.visualButton.title = this.fullMode
            ? "Restore Radio"
            : "Full Video";
    }

    /* =====================================
       CLEANUP
    ===================================== */

    destroy() {
        this.destroyed = true;
        this.transitionToken++;

        clearTimeout(this.fadeTimer);
        clearTimeout(this.retryTimer);
        clearInterval(this.monitorTimer);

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
            "pointerdown",
            this.onUserInteraction
        );

        document.removeEventListener(
            "touchstart",
            this.onUserInteraction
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
   INITIALIZE ONCE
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
