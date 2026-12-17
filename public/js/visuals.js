/* ============================================
   BOARDWALK SKATE RADIO
   BACKGROUND VIDEO VISUALS CONTROLLER

   PLAYLISTS:
   /data/backgrounds.json
   /data/backgrounds2.json

   FEATURES:
   - Two combined video collections
   - Continuous shuffled playback
   - 3-second video crossfades
   - Muted background videos
   - Centered radio in normal mode
   - Bottom-right radio in full video mode
   - Click mini radio to restore
   - Existing player visuals preserved
============================================ */

const PLAYLISTS = [
    "/data/backgrounds.json",
    "/data/backgrounds2.json"
];

const CROSSFADE_SECONDS = 3;

let backgroundController = null;

/* ============================================
   BACKGROUND CONTROLLER
============================================ */

class BoardwalkBackgroundVisuals {
    constructor() {
        this.widget = document.getElementById(
            "boardwalk-radio-widget"
        );

        this.container = null;
        this.layers = [];

        this.videos = [];
        this.queue = [];

        this.activeLayer = 0;
        this.index = 0;

        this.fullMode = false;
        this.transitioning = false;
        this.running = false;

        this.transitionTimer = null;
        this.fallbackTimer = null;

        this.toggleButton = null;

        this.init();
    }

    /* =====================================
       INITIALIZE
    ===================================== */

    async init() {
        this.createBackground();
        this.installStyles();
        this.createVisualButton();
        this.bindEvents();

        await this.loadPlaylists();
    }

    /* =====================================
       LOAD BOTH JSON FILES
    ===================================== */

    async loadPlaylists() {
        const results = await Promise.allSettled(
            PLAYLISTS.map(async path => {
                const response = await fetch(path, {
                    cache: "no-store"
                });

                if (!response.ok) {
                    throw new Error(
                        `${path}: HTTP ${response.status}`
                    );
                }

                return response.json();
            })
        );

        const combined = [];

        results.forEach((result, index) => {
            if (result.status !== "fulfilled") {
                console.error(
                    "Background playlist failed:",
                    PLAYLISTS[index],
                    result.reason
                );
                return;
            }

            const data = result.value;

            const entries = Array.isArray(data)
                ? data
                : Array.isArray(data.videos)
                    ? data.videos
                    : [];

            entries.forEach(entry => {
                const src = typeof entry === "string"
                    ? entry
                    : entry?.src;

                if (
                    typeof src === "string" &&
                    (
                        src.startsWith("https://") ||
                        src.startsWith("/")
                    )
                ) {
                    combined.push({
                        src,
                        title: entry?.title || "Longboard Performance"
                    });
                }
            });
        });

        // Remove duplicate video URLs.

        this.videos = combined.filter(
            (video, index, array) =>
                array.findIndex(
                    item => item.src === video.src
                ) === index
        );

        if (!this.videos.length) {
            console.error(
                "No valid background videos found."
            );
            return;
        }

        console.log(
            `Boardwalk Visuals: ${this.videos.length} videos loaded.`
        );

        this.shuffleQueue();
        this.running = true;

        await this.startFirstVideo();
    }

    /* =====================================
       SHUFFLE PLAYLIST
    ===================================== */

    shuffleQueue() {
        this.queue = [...this.videos];

        for (let i = this.queue.length - 1; i > 0; i--) {
            const j = Math.floor(
                Math.random() * (i + 1)
            );

            [
                this.queue[i],
                this.queue[j]
            ] = [
                this.queue[j],
                this.queue[i]
            ];
        }

        this.index = 0;
    }

    nextItem() {
        if (this.index >= this.queue.length) {
            const previous =
                this.queue[this.queue.length - 1]?.src;

            this.shuffleQueue();

            if (
                this.queue.length > 1 &&
                this.queue[0].src === previous
            ) {
                const first = this.queue.shift();
                this.queue.push(first);
            }
        }

        return this.queue[this.index++];
    }

    /* =====================================
       CREATE TWO VIDEO LAYERS
    ===================================== */

    createBackground() {
        const existing = document.getElementById(
            "boardwalk-visual-background"
        );

        if (existing) {
            this.container = existing;
            existing.replaceChildren();
        } else {
            this.container = document.createElement("div");
            this.container.id = "boardwalk-visual-background";

            document.body.prepend(this.container);
        }

        for (let i = 0; i < 2; i++) {
            const video = document.createElement("video");

            video.className = "bsr-background-video";

            video.muted = true;
            video.defaultMuted = true;
            video.autoplay = false;
            video.playsInline = true;
            video.preload = "auto";

            video.controls = false;
            video.disablePictureInPicture = true;

            video.setAttribute("muted", "");
            video.setAttribute("playsinline", "");
            video.setAttribute("aria-hidden", "true");

            video.style.opacity = "0";

            video.addEventListener("timeupdate", () => {
                if (
                    this.layers[this.activeLayer] === video
                ) {
                    this.checkTransition();
                }
            });

            video.addEventListener("ended", () => {
                if (
                    this.layers[this.activeLayer] === video &&
                    !this.transitioning
                ) {
                    this.transitionToNext(true);
                }
            });

            video.addEventListener("error", () => {
                if (
                    this.layers[this.activeLayer] === video &&
                    !this.transitioning
                ) {
                    this.transitionToNext(true);
                }
            });

            this.container.appendChild(video);
            this.layers.push(video);
        }
    }

    /* =====================================
       START FIRST VIDEO
    ===================================== */

    async startFirstVideo() {
        const first = this.nextItem();
        const video = this.layers[0];

        video.src = first.src;
        video.load();

        this.activeLayer = 0;

        try {
            await video.play();

            video.style.opacity = "1";

            this.scheduleFallback(video);
        } catch (error) {
            console.warn(
                "Background playback blocked:",
                error
            );

            // Retry on the next user interaction.
            const retry = async () => {
                try {
                    await video.play();
                    video.style.opacity = "1";
                    this.scheduleFallback(video);
                } catch (err) {
                    console.warn(
                        "Video still unavailable:",
                        err
                    );
                }
            };

            document.addEventListener(
                "pointerdown",
                retry,
                { once: true }
            );
        }
    }

    /* =====================================
       MONITOR END OF VIDEO
    ===================================== */

    checkTransition() {
        if (this.transitioning || !this.running) {
            return;
        }

        const current = this.layers[this.activeLayer];

        if (
            !Number.isFinite(current.duration) ||
            current.duration <= 0
        ) {
            return;
        }

        const remaining =
            current.duration - current.currentTime;

        if (
            remaining <= CROSSFADE_SECONDS &&
            remaining > 0
        ) {
            this.transitionToNext(false);
        }
    }

    /* =====================================
       FALLBACK TIMER
    ===================================== */

    scheduleFallback(video) {
        clearTimeout(this.fallbackTimer);

        if (
            !Number.isFinite(video.duration) ||
            video.duration <= 0
        ) {
            return;
        }

        const remaining = Math.max(
            0,
            video.duration - video.currentTime
        );

        const wait = Math.max(
            0,
            remaining - CROSSFADE_SECONDS
        ) * 1000;

        this.fallbackTimer = setTimeout(() => {
            if (
                this.layers[this.activeLayer] === video &&
                !this.transitioning
            ) {
                this.transitionToNext(false);
            }
        }, wait);
    }

    /* =====================================
       3-SECOND CROSSFADE
    ===================================== */

    async transitionToNext(immediate = false) {
        if (
            this.transitioning ||
            !this.running ||
            !this.queue.length
        ) {
            return;
        }

        this.transitioning = true;

        clearTimeout(this.fallbackTimer);
        clearTimeout(this.transitionTimer);

        const outgoingIndex = this.activeLayer;
        const incomingIndex = 1 - outgoingIndex;

        const outgoing = this.layers[outgoingIndex];
        const incoming = this.layers[incomingIndex];

        const next = this.nextItem();

        incoming.pause();
        incoming.removeAttribute("src");

        incoming.style.transition = "none";
        incoming.style.opacity = "0";

        incoming.src = next.src;
        incoming.load();

        try {
            await incoming.play();
        } catch (error) {
            console.warn(
                "Next video failed:",
                next.src,
                error
            );

            this.transitioning = false;

            // Allow the current video to finish.
            if (outgoing.ended || outgoing.error) {
                this.scheduleRetry();
            }

            return;
        }

        const duration = immediate
            ? 0.35
            : CROSSFADE_SECONDS;

        // Incoming video is already playing.
        // Begin the visual crossfade.

        incoming.style.transition =
            `opacity ${duration}s ease-in-out`;

        outgoing.style.transition =
            `opacity ${duration}s ease-in-out`;

        // Force layout before changing opacity.
        void incoming.offsetWidth;

        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";

        this.transitionTimer = setTimeout(() => {
            outgoing.pause();

            outgoing.removeAttribute("src");
            outgoing.load();

            outgoing.style.opacity = "0";
            outgoing.style.transition = "none";

            this.activeLayer = incomingIndex;
            this.transitioning = false;

            this.scheduleFallback(incoming);

        }, duration * 1000);
    }

    scheduleRetry() {
        clearTimeout(this.fallbackTimer);

        this.fallbackTimer = setTimeout(() => {
            if (!this.transitioning && this.running) {
                this.transitionToNext(true);
            }
        }, 2000);
    }

    /* =====================================
       VISUAL MODE BUTTON
    ===================================== */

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

        this.toggleButton = button;

        this.updateButton();

        button.addEventListener("click", event => {
            event.stopPropagation();
            this.toggleMode();
        });
    }

    /* =====================================
       FULL VIDEO MODE
    ===================================== */

    toggleMode() {
        this.fullMode = !this.fullMode;

        document.body.classList.toggle(
            "bsr-full-video-mode",
            this.fullMode
        );

        if (this.widget) {
            this.widget.classList.toggle(
                "bsr-widget-mini",
                this.fullMode
            );
        }

        this.updateButton();

        window.dispatchEvent(
            new CustomEvent("radio:visual-mode", {
                detail: {
                    fullVideo: this.fullMode
                }
            })
        );
    }

    restoreRadio() {
        if (!this.fullMode) return;

        this.toggleMode();
    }

    updateButton() {
        if (!this.toggleButton) return;

        this.toggleButton.textContent = this.fullMode
            ? "SHOW RADIO"
            : "FULL VIDEO";

        this.toggleButton.setAttribute(
            "aria-pressed",
            String(this.fullMode)
        );

        this.toggleButton.setAttribute(
            "aria-label",
            this.fullMode
                ? "Restore Radio Widget"
                : "Watch Full Video"
        );
    }

    /* =====================================
       EVENTS
    ===================================== */

    bindEvents() {
        window.addEventListener(
            "radio:toggle-visuals",
            () => this.toggleMode()
        );

        if (this.widget) {
            this.widget.addEventListener(
                "click",
                event => {
                    if (!this.fullMode) return;

                    // Let the user restore the radio by
                    // clicking its outer boombox image,
                    // without interfering with controls.

                    if (
                        event.target.closest(
                            "button, iframe, a"
                        )
                    ) {
                        return;
                    }

                    this.restoreRadio();
                }
            );
        }

        document.addEventListener(
            "visibilitychange",
            () => {
                if (!document.hidden) {
                    const current =
                        this.layers[this.activeLayer];

                    if (
                        current &&
                        current.paused &&
                        this.running
                    ) {
                        current.play().catch(() => {});
                    }
                }
            }
        );
    }

    /* =====================================
       VIDEO STYLES
    ===================================== */

    installStyles() {
        if (
            document.getElementById(
                "bsr-background-controller-styles"
            )
        ) {
            return;
        }

        const style = document.createElement("style");

        style.id = "bsr-background-controller-styles";

        style.textContent = `
            #boardwalk-visual-background {
                position: fixed;
                inset: 0;
                width: 100%;
                height: 100%;
                overflow: hidden;
                pointer-events: none;
                background: #080e18;
            }

            #boardwalk-visual-background
            .bsr-background-video {
                position: absolute;
                inset: 0;
                display: block;
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center;
                pointer-events: none;
                will-change: opacity;
            }

            #boardwalk-radio-widget {
                margin-left: auto;
                margin-right: auto;
            }

            body.bsr-full-video-mode
            #boardwalk-radio-widget {
                position: fixed !important;
                right: 18px !important;
                bottom: 18px !important;
                left: auto !important;
                top: auto !important;
                z-index: 9999 !important;
                width: min(280px, 42vw) !important;
                margin: 0 !important;
            }

            @media (max-width: 600px) {
                body.bsr-full-video-mode
                #boardwalk-radio-widget {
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
        this.running = false;

        clearTimeout(this.transitionTimer);
        clearTimeout(this.fallbackTimer);

        this.layers.forEach(video => {
            video.pause();
            video.removeAttribute("src");
            video.load();
        });

        this.container?.remove();

        this.toggleButton?.remove();

        document.body.classList.remove(
            "bsr-full-video-mode"
        );

        if (this.widget) {
            this.widget.classList.remove(
                "bsr-widget-mini"
            );
        }

        backgroundController = null;
    }
}

/* ============================================
   EXISTING PLAYER VISUALS
   KEEP STILL IMAGE ROTATION
============================================ */

export async function loadPlayerVisual() {
    const player = document.getElementById(
        "visualPlayer"
    );

    if (!player) return;

    try {
        const response = await fetch(
            "/radio/data/players-visuals.json"
        );

        if (!response.ok) {
            throw new Error(
                `Player visuals HTTP ${response.status}`
            );
        }

        const config = await response.json();

        const entries = Object.entries(
            config.visuals || {}
        ).filter(([, visual]) =>
            visual &&
            typeof visual.src === "string"
        );

        if (!entries.length) return;

        let index = entries.findIndex(
            ([key]) => key === config.active
        );

        if (index < 0) index = 0;

        const showVisual = () => {
            const visual = entries[index][1];

            player.replaceChildren();

            const img = document.createElement("img");

            img.src = visual.src;
            img.alt = "";

            img.style.width = "100%";
            img.style.height = "100%";
            img.style.objectFit = "cover";
            img.style.pointerEvents = "none";

            if (visual.rotate === true) {
                img.classList.add("player-rotate");
            }

            player.appendChild(img);
        };

        showVisual();

        if (entries.length > 1) {
            window.setInterval(() => {
                index = (index + 1) % entries.length;
                showVisual();
            }, 12000);
        }

    } catch (error) {
        console.error(
            "Player visual failed:",
            error
        );
    }
}

/* ============================================
   INITIALIZE BACKGROUND VIDEOS
============================================ */

function initializeBackgroundVisuals() {
    if (backgroundController) return;

    backgroundController =
        new BoardwalkBackgroundVisuals();

    window.boardwalkBackgroundVisuals =
        backgroundController;
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeBackgroundVisuals,
        { once: true }
    );
} else {
    initializeBackgroundVisuals();
}

export default loadPlayerVisual;
