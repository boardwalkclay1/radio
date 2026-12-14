/*
==================================================
BOARDWALK SKATE RADIO
BACKGROUND SYSTEM

IMAGE BACKGROUNDS:
30 seconds per image

VIDEO BACKGROUNDS:
Play entire video

TRANSITIONS:
10-second crossfade

SEQUENCE:
IMAGE → VIDEO → IMAGE → VIDEO

JSON FILES:
/data/radio-backgrounds.json
/data/backgrounds2.json

BOOMBOX WIDGET REMAINS UNTOUCHED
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

        /* =====================================
           JSON SOURCES
        ===================================== */

        this.imageJSON = "/data/radio-backgrounds.json";
        this.videoJSON = "/data/backgrounds2.json";

        /* =====================================
           COLLECTIONS
        ===================================== */

        this.images = [];
        this.videos = [];

        this.imageIndex = 0;
        this.videoIndex = 0;

        this.shuffle = true;

        /* =====================================
           TIMING
        ===================================== */

        this.interval = 30000;
        this.fadeDuration = 10000;

        /* =====================================
           STATE
        ===================================== */

        this.currentType = "image";

        this.activeElement = null;

        this.timer = null;
        this.transitionTimer = null;

        this.transitioning = false;
        this.destroyed = false;
        this.paused = false;

        this.videoEndHandler = null;
        this.videoErrorHandler = null;

        this.init();

        window.radioBackgrounds = this;
    }

    /* =====================================
       INITIALIZE
    ===================================== */

    async init() {

        try {

            await this.loadBackgrounds();

            if (this.destroyed) {
                return;
            }

            if (
                !this.images.length &&
                !this.videos.length
            ) {

                console.warn(
                    "RadioBackgrounds: No backgrounds available."
                );

                return;
            }

            this.setupContainer();

            if (this.images.length) {

                this.currentType = "image";

                await this.showFirstImage();

            } else {

                this.currentType = "video";

                await this.showFirstVideo();

            }

            console.log(
                "Boardwalk Skate Radio Backgrounds Ready"
            );

        } catch (error) {

            console.error(
                "RadioBackgrounds initialization:",
                error
            );

        }

    }

    /* =====================================
       LOAD BOTH JSON FILES
    ===================================== */

    async loadBackgrounds() {

        const results = await Promise.allSettled([

            fetch(this.imageJSON),

            fetch(this.videoJSON)

        ]);

        /* =====================================
           ORIGINAL IMAGE JSON
        ===================================== */

        if (results[0].status === "fulfilled") {

            try {

                const response = results[0].value;

                if (!response.ok) {
                    throw new Error(
                        "Image background JSON unavailable."
                    );
                }

                const config = await response.json();

                if (
                    config.enabled !== false &&
                    Array.isArray(config.images)
                ) {

                    this.images = config.images.filter(
                        image =>
                            typeof image === "string" &&
                            image.trim().length > 0
                    );

                    this.shuffle = config.shuffle !== false;

                }

            } catch (error) {

                console.warn(
                    "Image backgrounds:",
                    error
                );

            }

        }

        /* =====================================
           VIDEO JSON
        ===================================== */

        if (results[1].status === "fulfilled") {

            try {

                const response = results[1].value;

                if (!response.ok) {
                    throw new Error(
                        "Video background JSON unavailable."
                    );
                }

                const config = await response.json();

                if (
                    config.enabled !== false &&
                    Array.isArray(config.backgrounds)
                ) {

                    this.videos = config.backgrounds.filter(
                        video =>
                            video &&
                            typeof video.src === "string" &&
                            video.src.trim().length > 0
                    );

                }

            } catch (error) {

                console.warn(
                    "Video backgrounds:",
                    error
                );

            }

        }

        /* =====================================
           SHUFFLE COLLECTIONS
        ===================================== */

        if (this.shuffle) {

            this.shuffleArray(this.images);
            this.shuffleArray(this.videos);

        }

        console.log(
            "Radio images loaded:",
            this.images.length
        );

        console.log(
            "Radio videos loaded:",
            this.videos.length
        );

    }

    /* =====================================
       CONTAINER SETUP
    ===================================== */

    setupContainer() {

        Object.assign(this.container.style, {

            position: "fixed",
            inset: "0",

            width: "100%",
            height: "100%",

            overflow: "hidden",

            pointerEvents: "none",

            zIndex: "0",

            backgroundColor: "#000"

        });

        this.container.replaceChildren();

    }

    /* =====================================
       SHUFFLE
    ===================================== */

    shuffleArray(array) {

        for (let i = array.length - 1; i > 0; i--) {

            const j = Math.floor(
                Math.random() * (i + 1)
            );

            [array[i], array[j]] = [
                array[j],
                array[i]
            ];

        }

    }

    /* =====================================
       COMMON MEDIA STYLING
    ===================================== */

    styleMedia(element) {

        Object.assign(element.style, {

            position: "absolute",

            inset: "0",

            width: "100%",
            height: "100%",

            objectFit: "cover",
            objectPosition: "center",

            opacity: "0",

            transition:
                `opacity ${this.fadeDuration}ms ease-in-out`,

            pointerEvents: "none",

            zIndex: "0"

        });

        return element;

    }

    /* =====================================
       CREATE IMAGE
    ===================================== */

    createImage(src) {

        const image = document.createElement("img");

        image.alt = "";
        image.decoding = "async";

        this.styleMedia(image);

        image.src = src;

        return image;

    }

    /* =====================================
       LOAD IMAGE
    ===================================== */

    loadImage(src) {

        return new Promise((resolve, reject) => {

            const image = this.createImage(src);

            image.onload = () => {
                resolve(image);
            };

            image.onerror = () => {

                reject(
                    new Error(
                        `Background image failed: ${src}`
                    )
                );

            };

            if (image.complete) {

                if (image.naturalWidth > 0) {
                    resolve(image);
                }

            }

        });

    }

    /* =====================================
       CREATE VIDEO
    ===================================== */

    createVideo(config) {

        const video = document.createElement("video");

        video.muted = true;
        video.defaultMuted = true;

        video.autoplay = false;
        video.loop = false;

        video.playsInline = true;

        video.preload = "auto";

        video.controls = false;

        video.disablePictureInPicture = true;

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("muted", "");

        this.styleMedia(video);

        const source = document.createElement("source");

        source.src = config.src;

        source.type =
            config.type ||
            (config.src.toLowerCase().includes(".mov")
                ? "video/quicktime"
                : "video/mp4");

        video.appendChild(source);

        return video;

    }

    /* =====================================
       LOAD VIDEO
    ===================================== */

    loadVideo(config) {

        return new Promise((resolve, reject) => {

            const video = this.createVideo(config);

            let settled = false;

            const timeout = setTimeout(() => {

                fail(
                    new Error(
                        `Video loading timed out: ${config.src}`
                    )
                );

            }, 20000);

            const cleanup = () => {

                clearTimeout(timeout);

                video.removeEventListener(
                    "loadeddata",
                    ready
                );

                video.removeEventListener(
                    "error",
                    fail
                );

                video.querySelectorAll("source").forEach(
                    source => {
                        source.removeEventListener(
                            "error",
                            fail
                        );
                    }
                );

            };

            const ready = () => {

                if (settled) return;

                settled = true;

                cleanup();

                resolve(video);

            };

            const fail = error => {

                if (settled) return;

                settled = true;

                cleanup();

                video.removeAttribute("src");

                video.querySelectorAll("source").forEach(
                    source => source.removeAttribute("src")
                );

                video.load();

                reject(
                    error instanceof Error
                        ? error
                        : new Error(
                            `Video failed: ${config.src}`
                        )
                );

            };

            video.addEventListener(
                "loadeddata",
                ready
            );

            video.addEventListener(
                "error",
                fail
            );

            video.querySelectorAll("source").forEach(
                source => {
                    source.addEventListener(
                        "error",
                        fail
                    );
                }
            );

            video.load();

        });

    }

    /* =====================================
       FIRST IMAGE
    ===================================== */

    async showFirstImage() {

        for (
            let attempts = 0;
            attempts < this.images.length;
            attempts++
        ) {

            try {

                const image = await this.loadImage(
                    this.images[this.imageIndex]
                );

                if (this.destroyed) return;

                image.style.transition = "none";
                image.style.opacity = "1";

                this.container.appendChild(image);

                this.activeElement = image;
                this.currentType = "image";

                this.startImageTimer();

                return;

            } catch (error) {

                console.warn(error.message);

                this.advanceImageIndex();

            }

        }

        if (this.videos.length) {

            await this.showFirstVideo();

        }

    }

    /* =====================================
       FIRST VIDEO
    ===================================== */

    async showFirstVideo() {

        for (
            let attempts = 0;
            attempts < this.videos.length;
            attempts++
        ) {

            try {

                const video = await this.loadVideo(
                    this.videos[this.videoIndex]
                );

                if (this.destroyed) return;

                video.style.transition = "none";
                video.style.opacity = "1";

                this.container.appendChild(video);

                this.activeElement = video;
                this.currentType = "video";

                await this.startVideo(video);

                return;

            } catch (error) {

                console.warn(error.message);

                this.advanceVideoIndex();

            }

        }

        if (this.images.length) {

            await this.showFirstImage();

        }

    }

    /* =====================================
       IMAGE TIMER
       30 SECONDS
    ===================================== */

    startImageTimer() {

        this.stopTimer();

        if (
            this.destroyed ||
            this.paused
        ) {
            return;
        }

        this.timer = setTimeout(() => {

            this.next();

        }, this.interval);

    }

    /* =====================================
       START VIDEO
       PLAY UNTIL FINISHED
    ===================================== */

    async startVideo(video) {

        if (
            this.destroyed ||
            this.paused ||
            !video
        ) {
            return;
        }

        this.removeVideoListeners();

        this.videoEndHandler = () => {

            if (
                this.destroyed ||
                this.transitioning
            ) {
                return;
            }

            console.log(
                "Background video finished."
            );

            this.next();

        };

        this.videoErrorHandler = () => {

            if (
                this.destroyed ||
                this.transitioning
            ) {
                return;
            }

            console.warn(
                "Background video playback failed."
            );

            this.next();

        };

        video.addEventListener(
            "ended",
            this.videoEndHandler,
            { once: true }
        );

        video.addEventListener(
            "error",
            this.videoErrorHandler,
            { once: true }
        );

        try {

            await video.play();

            console.log(
                "Playing background video:",
                this.videos[this.videoIndex]?.name
            );

        } catch (error) {

            console.warn(
                "Background video could not start:",
                error
            );

            this.removeVideoListeners();

            this.next();

        }

    }

    /* =====================================
       REMOVE VIDEO LISTENERS
    ===================================== */

    removeVideoListeners() {

        if (
            this.activeElement instanceof HTMLVideoElement
        ) {

            if (this.videoEndHandler) {

                this.activeElement.removeEventListener(
                    "ended",
                    this.videoEndHandler
                );

            }

            if (this.videoErrorHandler) {

                this.activeElement.removeEventListener(
                    "error",
                    this.videoErrorHandler
                );

            }

        }

        this.videoEndHandler = null;
        this.videoErrorHandler = null;

    }

    /* =====================================
       NEXT BACKGROUND
    ===================================== */

    async next() {

        if (
            this.destroyed ||
            this.transitioning ||
            this.paused
        ) {
            return;
        }

        this.stopTimer();

        this.transitioning = true;

        let nextType;

        /* =====================================
           ALTERNATE IMAGE / VIDEO
        ===================================== */

        if (
            this.currentType === "image" &&
            this.videos.length
        ) {

            nextType = "video";

        } else if (
            this.currentType === "video" &&
            this.images.length
        ) {

            nextType = "image";

        } else {

            nextType = this.currentType;

        }

        let nextElement = null;

        /* =====================================
           LOAD NEXT VIDEO
        ===================================== */

        if (nextType === "video") {

            for (
                let attempts = 0;
                attempts < this.videos.length;
                attempts++
            ) {

                this.advanceVideoIndex();

                try {

                    nextElement = await this.loadVideo(
                        this.videos[this.videoIndex]
                    );

                    break;

                } catch (error) {

                    console.warn(error.message);

                }

            }

        }

        /* =====================================
           LOAD NEXT IMAGE
        ===================================== */

        if (nextType === "image") {

            for (
                let attempts = 0;
                attempts < this.images.length;
                attempts++
            ) {

                this.advanceImageIndex();

                try {

                    nextElement = await this.loadImage(
                        this.images[this.imageIndex]
                    );

                    break;

                } catch (error) {

                    console.warn(error.message);

                }

            }

        }

        if (this.destroyed) return;

        /* =====================================
           FAILED MEDIA FALLBACK
        ===================================== */

        if (!nextElement) {

            console.warn(
                "Unable to load next background."
            );

            this.transitioning = false;

            if (
                this.currentType === "image"
            ) {

                this.startImageTimer();

            } else if (
                this.activeElement instanceof HTMLVideoElement
            ) {

                this.activeElement.currentTime = 0;

                await this.startVideo(
                    this.activeElement
                );

            }

            return;

        }

        /* =====================================
           CROSSFADE
        ===================================== */

        const previousElement = this.activeElement;

        nextElement.style.zIndex = "1";

        if (previousElement) {

            previousElement.style.zIndex = "0";

        }

        this.container.appendChild(nextElement);

        /* =====================================
           START VIDEO DURING FADE
        ===================================== */

        if (
            nextElement instanceof HTMLVideoElement
        ) {

            nextElement.muted = true;

            try {

                await nextElement.play();

            } catch (error) {

                console.warn(
                    "Unable to start incoming video:",
                    error
                );

                nextElement.remove();

                this.transitioning = false;

                if (this.currentType === "image") {
                    this.startImageTimer();
                }

                return;

            }

        }

        /* =====================================
           10-SECOND FADE
        ===================================== */

        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                if (this.destroyed) return;

                nextElement.style.opacity = "1";

            });

        });

        await new Promise(resolve => {

            this.transitionTimer = setTimeout(
                resolve,
                this.fadeDuration
            );

        });

        if (this.destroyed) return;

        /* =====================================
           REMOVE PREVIOUS BACKGROUND
        ===================================== */

        this.removeVideoListeners();

        if (previousElement) {

            if (
                previousElement instanceof HTMLVideoElement
            ) {

                previousElement.pause();

                previousElement.removeAttribute("src");

                previousElement
                    .querySelectorAll("source")
                    .forEach(source => {
                        source.removeAttribute("src");
                    });

                previousElement.load();

            }

            previousElement.remove();

        }

        nextElement.style.zIndex = "0";

        this.activeElement = nextElement;
        this.currentType = nextType;

        this.transitioning = false;

        /* =====================================
           CONTINUE PLAYBACK
        ===================================== */

        if (nextType === "image") {

            this.startImageTimer();

        } else {

            this.removeVideoListeners();

            this.videoEndHandler = () => {

                if (
                    this.destroyed ||
                    this.transitioning
                ) {
                    return;
                }

                this.next();

            };

            this.videoErrorHandler = () => {

                if (
                    this.destroyed ||
                    this.transitioning
                ) {
                    return;
                }

                this.next();

            };

            nextElement.addEventListener(
                "ended",
                this.videoEndHandler,
                { once: true }
            );

            nextElement.addEventListener(
                "error",
                this.videoErrorHandler,
                { once: true }
            );

            /* Video may finish during crossfade */

            if (nextElement.ended) {

                this.next();

            }

        }

    }

    /* =====================================
       IMAGE INDEX
    ===================================== */

    advanceImageIndex() {

        if (!this.images.length) return;

        this.imageIndex =
            (this.imageIndex + 1) %
            this.images.length;

        if (
            this.shuffle &&
            this.imageIndex === 0
        ) {

            this.shuffleArray(this.images);

        }

    }

    /* =====================================
       VIDEO INDEX
    ===================================== */

    advanceVideoIndex() {

        if (!this.videos.length) return;

        this.videoIndex =
            (this.videoIndex + 1) %
            this.videos.length;

        if (
            this.shuffle &&
            this.videoIndex === 0
        ) {

            this.shuffleArray(this.videos);

        }

    }

    /* =====================================
       STOP TIMER
    ===================================== */

    stopTimer() {

        if (this.timer !== null) {

            clearTimeout(this.timer);

            this.timer = null;

        }

    }

    /* =====================================
       PAUSE
    ===================================== */

    pause() {

        this.paused = true;

        this.stopTimer();

        if (
            this.activeElement instanceof HTMLVideoElement
        ) {

            this.activeElement.pause();

        }

    }

    /* =====================================
       RESUME
    ===================================== */

    resume() {

        if (this.destroyed) return;

        this.paused = false;

        if (this.transitioning) return;

        if (
            this.currentType === "video" &&
            this.activeElement instanceof HTMLVideoElement
        ) {

            this.activeElement.play().catch(
                error => console.warn(error)
            );

        } else {

            this.startImageTimer();

        }

    }

    /* =====================================
       DESTROY
    ===================================== */

    destroy() {

        this.destroyed = true;

        this.stopTimer();

        if (this.transitionTimer !== null) {

            clearTimeout(this.transitionTimer);

            this.transitionTimer = null;

        }

        this.removeVideoListeners();

        this.container
            ?.querySelectorAll("video")
            .forEach(video => {

                video.pause();

                video.removeAttribute("src");

                video
                    .querySelectorAll("source")
                    .forEach(source => {
                        source.removeAttribute("src");
                    });

                video.load();

            });

        this.container?.replaceChildren();

        this.activeElement = null;

        this.images = [];
        this.videos = [];

        if (
            window.radioBackgrounds === this
        ) {

            delete window.radioBackgrounds;

        }

    }

}

/* =====================================
   INITIALIZE
===================================== */

function initializeRadioBackgrounds() {

    if (!window.radioBackgrounds) {

        window.radioBackgrounds =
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
