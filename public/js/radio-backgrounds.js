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

        this.container.replaceChildren();

        this.players = [0, 1].map(() => {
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
                transition: "opacity 3s ease",
                pointerEvents: "none"
            });

            this.container.appendChild(video);
            return video;
        });

        this.players.forEach((video, i) => {
            video.addEventListener("timeupdate", () => {
                if (i !== this.active || this.switching) return;

                if (
                    Number.isFinite(video.duration) &&
                    video.duration - video.currentTime <= 3
                ) {
                    this.next();
                }
            });

            video.addEventListener("ended", () => {
                if (i === this.active) this.next();
            });

            video.addEventListener("error", () => {
                console.warn("Video failed:", video.currentSrc);
                if (i === this.active) this.next();
            });
        });

        window.radioBackgrounds = this;
        this.init();
    }

    async init() {
        const results = await Promise.allSettled(
            this.sources.map(async url => {
                const response = await fetch(url);
                if (!response.ok) throw new Error(url);
                return response.json();
            })
        );

        for (const result of results) {
            if (result.status !== "fulfilled") continue;

            const data = result.value;
            const items = Array.isArray(data)
                ? data
                : data.videos || data.backgrounds || [];

            for (const item of items) {
                const src = typeof item === "string"
                    ? item
                    : item.src;

                if (typeof src === "string" && src.trim()) {
                    this.playlist.push(src);
                }
            }
        }

        this.playlist = [...new Set(this.playlist)];

        if (!this.playlist.length) {
            console.error("No background videos found.");
            return;
        }

        this.shuffle();
        this.playFirst();

        document.addEventListener("touchstart", () => {
            this.players[this.active].play().catch(() => {});
        }, { passive: true });

        document.addEventListener("click", () => {
            this.players[this.active].play().catch(() => {});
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
        if (this.index >= this.playlist.length) {
            this.shuffle();
            this.index = 0;
        }

        return this.playlist[this.index++];
    }

    async playFirst() {
        const video = this.players[0];

        video.src = this.getNext();
        video.load();
        video.style.opacity = "1";

        try {
            await video.play();
        } catch (error) {
            console.warn("Tap screen to start video:", error);
        }
    }

    async next() {
        if (this.switching || !this.playlist.length) return;

        this.switching = true;

        const oldVideo = this.players[this.active];
        const nextIndex = 1 - this.active;
        const newVideo = this.players[nextIndex];

        newVideo.pause();
        newVideo.src = this.getNext();
        newVideo.style.opacity = "0";
        newVideo.style.zIndex = "2";
        oldVideo.style.zIndex = "1";
        newVideo.load();

        try {
            await newVideo.play();
        } catch (error) {
            console.warn("Next video failed:", error);
            this.switching = false;
            setTimeout(() => this.next(), 2000);
            return;
        }

        newVideo.style.opacity = "1";
        oldVideo.style.opacity = "0";

        setTimeout(() => {
            oldVideo.pause();
            oldVideo.removeAttribute("src");
            oldVideo.load();

            this.active = nextIndex;
            this.switching = false;

            if (newVideo.ended) this.next();
        }, this.fadeTime);
    }
}

function startRadioBackgrounds() {
    if (!window.radioBackgrounds) {
        new RadioBackgrounds();
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startRadioBackgrounds);
} else {
    startRadioBackgrounds();
}

export default RadioBackgrounds;
