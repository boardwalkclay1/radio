/* BOARDWALK SKATE RADIO - BACKGROUND VIDEOS */

class RadioBackgrounds {
    constructor() {
        if (window.radioBackgrounds) return window.radioBackgrounds;

        this.container = document.getElementById("bgCycle");
        if (!this.container) return;

        this.sources = [
            "/data/backgrounds.json",
            "/data/backgrounds2.json"
        ];

        this.playlist = [];
        this.index = 0;
        this.active = 0;
        this.switching = false;
        this.fadeTime = 3000;
        this.failed = new Set();
        this.retryTimer = null;

        this.container.replaceChildren();

        this.players = [0, 1].map((_, i) => {
            const video = document.createElement("video");

            video.muted = true;
            video.defaultMuted = true;
            video.playsInline = true;
            video.autoplay = true;
            video.loop = false;
            video.preload = "auto";

            video.setAttribute("muted", "");
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");
            video.setAttribute("autoplay", "");

            Object.assign(video.style, {
                position: "absolute",
                inset: "0",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: "0",
                zIndex: String(i + 1),
                transition: "opacity 3s ease",
                pointerEvents: "none"
            });

            video.addEventListener("timeupdate", () => {
                if (i !== this.active || this.switching) return;

                if (
                    Number.isFinite(video.duration) &&
                    video.duration > 0 &&
                    video.duration - video.currentTime <= 3
                ) {
                    this.next();
                }
            });

            video.addEventListener("ended", () => {
                if (i === this.active && !this.switching) {
                    this.next(true);
                }
            });

            video.addEventListener("error", () => {
                if (i !== this.active || this.switching) return;

                console.warn("Video failed:", video.currentSrc);
                this.failed.add(video.src);
                this.next(true);
            });

            this.container.appendChild(video);
            return video;
        });

        window.radioBackgrounds = this;

        this.init();
    }

    async init() {
        const results = await Promise.allSettled(
            this.sources.map(async url => {
                const response = await fetch(url, {
                    cache: "no-store"
                });

                if (!response.ok) throw new Error(url);

                return response.json();
            })
        );

        for (const result of results) {
            if (result.status !== "fulfilled") continue;

            const data = result.value;

            if (data?.enabled === false) continue;

            const items = Array.isArray(data)
                ? data
                : data.videos || data.backgrounds || [];

            if (!Array.isArray(items)) continue;

            for (const item of items) {
                const src = typeof item === "string"
                    ? item
                    : item?.src;

                if (typeof src === "string" && src.trim()) {
                    this.playlist.push(
                        new URL(src, location.origin).href
                    );
                }
            }
        }

        this.playlist = [...new Set(this.playlist)];

        if (!this.playlist.length) {
            console.error("No background videos found.");
            return;
        }

        this.shuffle();
        await this.playFirst();

        const retry = () => {
            const video = this.players[this.active];

            if (video.paused && !this.switching && video.src) {
                video.play().catch(() => {});
            }
        };

        document.addEventListener("touchstart", retry, {
            passive: true
        });

        document.addEventListener("click", retry);

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) retry();
        });
    }

    shuffle() {
        for (let i = this.playlist.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [this.playlist[i], this.playlist[j]] =
                [this.playlist[j], this.playlist[i]];
        }
    }

    getNext() {
        if (!this.playlist.length) return null;

        if (this.index >= this.playlist.length) {
            this.shuffle();
            this.index = 0;
        }

        return this.playlist[this.index++];
    }

    async startVideo(video) {
        video.muted = true;
        video.playsInline = true;

        try {
            await video.play();
            return true;
        } catch (error) {
            console.warn("Video playback failed:", error);
            return false;
        }
    }

    async playFirst() {
        const video = this.players[0];

        for (let i = 0; i < this.playlist.length; i++) {
            const src = this.getNext();

            if (this.failed.has(src)) continue;

            video.src = src;
            video.load();

            const started = await this.startVideo(video);

            if (started) {
                video.style.opacity = "1";
                return;
            }

            if (video.error) {
                this.failed.add(src);
                continue;
            }

            // Autoplay may require a tap.
            video.style.opacity = "1";
            return;
        }

        console.error("No playable background videos.");
    }

    async next(immediate = false) {
        if (this.switching || !this.playlist.length) return;

        this.switching = true;
        clearTimeout(this.retryTimer);

        const oldVideo = this.players[this.active];
        const nextIndex = 1 - this.active;
        const newVideo = this.players[nextIndex];

        let started = false;

        for (let i = 0; i < this.playlist.length; i++) {
            const src = this.getNext();

            if (this.failed.has(src)) continue;

            newVideo.pause();
            newVideo.style.transition = "none";
            newVideo.style.opacity = "0";
            newVideo.src = src;
            newVideo.load();

            started = await this.startVideo(newVideo);

            if (started) break;

            if (newVideo.error) {
                this.failed.add(src);
            } else {
                break;
            }
        }

        if (!started) {
            this.switching = false;

            this.retryTimer = setTimeout(() => {
                this.next(true);
            }, 3000);

            return;
        }

        const duration = immediate ? 350 : this.fadeTime;

        newVideo.style.zIndex = "3";
        oldVideo.style.zIndex = "2";

        newVideo.style.transition =
            `opacity ${duration}ms ease`;

        oldVideo.style.transition =
            `opacity ${duration}ms ease`;

        void newVideo.offsetWidth;

        newVideo.style.opacity = "1";
        oldVideo.style.opacity = "0";

        setTimeout(() => {
            oldVideo.pause();
            oldVideo.removeAttribute("src");
            oldVideo.load();

            this.active = nextIndex;
            this.switching = false;

            if (newVideo.ended) this.next(true);
        }, duration);
    }
}

function startRadioBackgrounds() {
    if (!window.radioBackgrounds) {
        new RadioBackgrounds();
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startRadioBackgrounds,
        { once: true }
    );
} else {
    startRadioBackgrounds();
}

export default RadioBackgrounds;
