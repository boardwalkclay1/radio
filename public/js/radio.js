import RadioMenu from "./modules/structure/radio-menu.js";
import navigation from "./modules/navigation.js";

const radio = {
    version: "3.1.1",

    modules: {
        navigation,
        RadioMenu
    },

    audio: null,
    playBtn: null,
    volumeBtn: null,

    async init() {
        if (navigation?.init) {
            await navigation.init();
        }

        // Menu initializes itself in radio-menu.js.
        if (!window.radioMenu) {
            window.radioMenu = new RadioMenu();
        }

        this.setupAudio();
        this.connectButtons();

        console.log("Boardwalk Skate Radio Ready");
    },

    setupAudio() {
        this.audio = new Audio("https://streaming.live365.com/a50095");
        this.audio.preload = "none";
        this.audio.crossOrigin = "anonymous";

        this.audio.addEventListener("play", () => {
            this.playBtn?.classList.remove("paused");
            this.playBtn?.classList.add("playing");
        });

        this.audio.addEventListener("pause", () => {
            this.playBtn?.classList.remove("playing");
            this.playBtn?.classList.add("paused");
        });

        this.audio.addEventListener("error", () => {
            console.error("Boardwalk Skate Radio: Audio stream error.");
        });
    },

    connectButtons() {
        this.playBtn = document.getElementById("playPauseBtn");
        this.volumeBtn = document.getElementById("volumeBtn");

        // PLAY / PAUSE
        this.playBtn?.addEventListener("click", async () => {
            if (this.audio.paused) {
                try {
                    await this.audio.play();
                } catch (error) {
                    console.error("Radio playback failed:", error);
                }
            } else {
                this.audio.pause();
            }
        });

        // VOLUME
        this.volumeBtn?.addEventListener("click", () => {
            this.audio.muted = !this.audio.muted;

            this.volumeBtn.classList.toggle(
                "muted",
                this.audio.muted
            );
        });
    }
};

window.radio = radio;

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => radio.init());
} else {
    radio.init();
}

export default radio;
