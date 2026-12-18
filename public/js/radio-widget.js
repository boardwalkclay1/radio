/* BOARDWALK SKATE RADIO - ANIMATED WIDGET */

class BoardwalkRadioWidget {
    constructor() {
        if (window.boardwalkRadioWidget) {
            return window.boardwalkRadioWidget;
        }

        this.container = document.getElementById(
            "boardwalk-radio-widget"
        );

        if (!this.container) return;

        this.state = {
            song: "BOARDWALK SKATE RADIO",
            artist: "Keep It Simple. Keep It Rolling.",
            playing: false,
            fullVideo: false
        };

        this.audio = null;
        this.connectedAudio = null;
        this.transitioning = false;
        this.danceTimer = null;
        this.modeTimer = null;

        this.streamURL =
            "https://streaming.live365.com/a50095";

        this.playerURL =
            "https://live365.com/embeds/v1/player/a50095?s=md&m=dark&c=mp3";

        this.build();
        this.bindEvents();

        window.boardwalkRadioWidget = this;
    }

    build() {
        this.container.innerHTML = `
            <div class="bsr-widget">

                <img
                    src="/img/icons/juky.jpg"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                    draggable="false"
                >

                <div class="bsr-screen">
                    <div class="bsr-live">● LIVE</div>
                    <div class="bsr-song" id="bsrSong">
                        BOARDWALK SKATE RADIO
                    </div>
                    <div class="bsr-artist" id="bsrArtist">
                        Keep It Simple. Keep It Rolling.
                    </div>
                </div>

                <button type="button"
                    class="bsr-button bsr-support"
                    aria-label="Support"
                    title="Support"></button>

                <button type="button"
                    class="bsr-button bsr-about"
                    aria-label="About"
                    title="About"></button>

                <button type="button"
                    class="bsr-button bsr-radio"
                    aria-label="Open Radio"
                    title="Open Radio"></button>

                <button type="button"
                    class="bsr-button bsr-play paused"
                    aria-label="Play Radio"
                    aria-pressed="false"
                    title="Play Radio"></button>

                <button type="button"
                    class="bsr-button bsr-menu"
                    aria-label="Open Menu"
                    aria-expanded="false"
                    title="Open Menu"></button>

                <div class="bsr-player">
                    <iframe
                        src="${this.playerURL.replace(/&/g, "&amp;")}"
                        title="Boardwalk Skate Radio Live365 Player"
                        loading="lazy"
                        allow="autoplay"
                    ></iframe>
                </div>

                <button type="button"
                    class="bsr-button bsr-large-one"
                    aria-label="Share Radio"
                    title="Share Radio"></button>

                <button type="button"
                    class="bsr-button bsr-large-two"
                    aria-label="Open Jukebox"
                    title="Jukebox"></button>

                <button type="button"
                    class="bsr-visuals-toggle"
                    aria-label="Watch Full Video"
                    aria-pressed="false"
                    title="Full Video">
                    <img
                        src="/img/icons/me-profile2.jpeg"
                        alt=""
                        draggable="false"
                    >
                </button>

            </div>
        `;

        this.widget = this.container.querySelector(".bsr-widget");
        this.playButton = this.container.querySelector(".bsr-play");
        this.menuButton = this.container.querySelector(".bsr-menu");
        this.visualButton = this.container.querySelector(
            ".bsr-visuals-toggle"
        );
        this.songElement = this.container.querySelector("#bsrSong");
        this.artistElement = this.container.querySelector("#bsrArtist");
    }

    bindEvents() {
        const bind = (selector, handler) => {
            this.container.querySelector(selector)
                ?.addEventListener("click", handler);
        };

        bind(".bsr-support", () => {
            location.href = "/pages/support.html";
        });

        bind(".bsr-about", () => {
            location.href = "/pages/about.html";
        });

        bind(".bsr-radio", () => {
            location.href = "/";
        });

        bind(".bsr-play", () => this.togglePlay());

        bind(".bsr-menu", () => {
            window.dispatchEvent(
                new CustomEvent("radio:toggle-menu")
            );
        });

        bind(".bsr-large-one", () => {
            window.dispatchEvent(
                new CustomEvent("radio:share")
            );
        });

        bind(".bsr-large-two", () => {
            location.href = "/jukebox/index.html";
        });

        bind(".bsr-visuals-toggle", () => {
            this.setFullVideo(true);
        });

        // Capture clicks before individual controls receive them.
        this.handleMiniClick = event => {
            if (!this.state.fullVideo) return;

            event.preventDefault();
            event.stopImmediatePropagation();

            this.setFullVideo(false);
        };

        this.widget.addEventListener(
            "click",
            this.handleMiniClick,
            true
        );

        this.handleMiniKeydown = event => {
            if (!this.state.fullVideo) return;

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                this.setFullVideo(false);
            }
        };

        this.widget.addEventListener(
            "keydown",
            this.handleMiniKeydown,
            true
        );

        this.handleVisualToggle = () => {
            this.setFullVideo(!this.state.fullVideo);
        };

        window.addEventListener(
            "radio:toggle-visuals",
            this.handleVisualToggle
        );

        this.handleRadioReady = () => {
            if (window.radio?.audio) {
                this.connectAudioEvents(window.radio.audio);
            }
        };

        this.handleRadioReady();

        window.addEventListener(
            "radio:ready",
            this.handleRadioReady
        );

        this.handleMenuOpen = () => {
            this.menuButton?.setAttribute(
                "aria-expanded",
                "true"
            );
        };

        this.handleMenuClose = () => {
            this.menuButton?.setAttribute(
                "aria-expanded",
                "false"
            );
        };

        window.addEventListener(
            "radio:menu-open",
            this.handleMenuOpen
        );

        window.addEventListener(
            "radio:menu-close",
            this.handleMenuClose
        );
    }

    /* FULL VIDEO MODE */

    setFullVideo(enabled) {
        enabled = Boolean(enabled);

        if (enabled === this.state.fullVideo) return;

        clearTimeout(this.modeTimer);
        clearTimeout(this.danceTimer);

        this.transitioning = false;
        this.state.fullVideo = enabled;

        this.container.classList.remove(
            "bsr-dancing",
            "bsr-swoop-in",
            "bsr-swoop-out"
        );

        document.body.classList.toggle(
            "bsr-full-video-mode",
            enabled
        );

        this.container.classList.toggle(
            "bsr-widget-mini",
            enabled
        );

        this.container.classList.add(
            enabled ? "bsr-swoop-in" : "bsr-swoop-out"
        );

        this.visualButton.setAttribute(
            "aria-pressed",
            String(enabled)
        );

        this.widget.setAttribute(
            "role",
            enabled ? "button" : "group"
        );

        this.widget.setAttribute(
            "aria-label",
            enabled
                ? "Restore Boardwalk Skate Radio"
                : "Boardwalk Skate Radio"
        );

        this.widget.tabIndex = enabled ? 0 : -1;

        this.modeTimer = setTimeout(() => {
            this.container.classList.remove(
                "bsr-swoop-in",
                "bsr-swoop-out"
            );

            if (!enabled && this.state.playing) {
                this.scheduleDance();
            }
        }, 900);

        window.dispatchEvent(
            new CustomEvent("radio:visual-mode", {
                detail: { fullVideo: enabled }
            })
        );
    }

    /* RADIO AUDIO */

    getAudio() {
        if (window.radio?.audio) {
            return window.radio.audio;
        }

        if (!this.audio) {
            this.audio = new Audio(this.streamURL);
            this.audio.preload = "none";
        }

        return this.audio;
    }

    async togglePlay() {
        const audio = this.getAudio();

        this.connectAudioEvents(audio);

        if (audio.paused) {
            try {
                await audio.play();
                this.setPlaying(true);
            } catch (error) {
                console.error("Radio playback failed:", error);
                this.setPlaying(false);
            }
        } else {
            audio.pause();
            this.setPlaying(false);
        }
    }

    connectAudioEvents(audio) {
        if (!audio || this.connectedAudio === audio) return;

        this.connectedAudio = audio;

        audio.addEventListener("play", () => this.setPlaying(true));
        audio.addEventListener("pause", () => this.setPlaying(false));
        audio.addEventListener("ended", () => this.setPlaying(false));
        audio.addEventListener("error", () => this.setPlaying(false));

        this.setPlaying(!audio.paused);
    }

    setPlaying(playing) {
        this.state.playing = Boolean(playing);

        this.playButton.classList.toggle("playing", playing);
        this.playButton.classList.toggle("paused", !playing);

        this.playButton.setAttribute(
            "aria-pressed",
            String(playing)
        );

        this.playButton.setAttribute(
            "aria-label",
            playing ? "Pause Radio" : "Play Radio"
        );

        this.playButton.title = playing
            ? "Pause Radio"
            : "Play Radio";

        this.container.classList.toggle("bsr-playing", playing);

        clearTimeout(this.danceTimer);
        this.container.classList.remove("bsr-dancing");

        if (playing && !this.state.fullVideo) {
            this.scheduleDance();
        }
    }

    /* DANCING */

    scheduleDance() {
        clearTimeout(this.danceTimer);

        if (!this.state.playing || this.state.fullVideo) return;

        this.danceTimer = setTimeout(() => {
            if (!this.state.playing || this.state.fullVideo) return;

            this.container.classList.add("bsr-dancing");

            this.danceTimer = setTimeout(() => {
                this.container.classList.remove("bsr-dancing");
                this.scheduleDance();
            }, 4200);

        }, 9000);
    }

    /* RADIO DISPLAY */

    updateSong(song, artist) {
        this.state.song = song || "BOARDWALK SKATE RADIO";
        this.state.artist =
            artist || "Keep It Simple. Keep It Rolling.";

        this.songElement.textContent = this.state.song;
        this.artistElement.textContent = this.state.artist;
    }

    startTicker() {
        // Reserved for Live365 metadata.
    }

    /* CLEANUP */

    destroy() {
        clearTimeout(this.danceTimer);
        clearTimeout(this.modeTimer);

        if (this.audio) {
            this.audio.pause();
            this.audio.removeAttribute("src");
            this.audio.load();
            this.audio = null;
        }

        this.widget.removeEventListener(
            "click",
            this.handleMiniClick,
            true
        );

        this.widget.removeEventListener(
            "keydown",
            this.handleMiniKeydown,
            true
        );

        window.removeEventListener(
            "radio:toggle-visuals",
            this.handleVisualToggle
        );

        window.removeEventListener(
            "radio:ready",
            this.handleRadioReady
        );

        window.removeEventListener(
            "radio:menu-open",
            this.handleMenuOpen
        );

        window.removeEventListener(
            "radio:menu-close",
            this.handleMenuClose
        );

        document.body.classList.remove("bsr-full-video-mode");

        this.container.replaceChildren();
        delete this.container.dataset.bsrInitialized;

        if (window.boardwalkRadioWidget === this) {
            delete window.boardwalkRadioWidget;
        }
    }
}

window.BoardwalkRadioWidget = BoardwalkRadioWidget;

function initializeBoardwalkRadioWidget() {
    const container = document.getElementById(
        "boardwalk-radio-widget"
    );

    if (!container || container.dataset.bsrInitialized) return;

    container.dataset.bsrInitialized = "true";
    new BoardwalkRadioWidget();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeBoardwalkRadioWidget,
        { once: true }
    );
} else {
    initializeBoardwalkRadioWidget();
}
