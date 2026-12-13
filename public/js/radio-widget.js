class BoardwalkRadioWidget {

    constructor(containerId = "boardwalk-radio-widget") {

        this.container =
            document.getElementById(containerId);

        if (!this.container) return;

        this.state = {
            station: "BOARDWALK SKATE RADIO",
            song: "Loading...",
            artist: "Please Wait...",
            listeners: 0,
            playing: false
        };

        this.render();
        this.attachEvents();
        this.loadData();
    }

    render() {

        this.container.innerHTML = `

            <div class="bsr-widget">

                <img
                    src="/img/radio/boombox.png"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                >

                <div class="bsr-overlay">

                    <div class="bsr-live">

                        <span class="bsr-live-dot"></span>

                        LIVE

                    </div>

                    <div class="bsr-screen">

                        <div class="bsr-station">
                            ${this.state.station}
                        </div>

                        <div id="bsrSong" class="bsr-song">
                            ${this.state.song}
                        </div>

                        <div id="bsrArtist" class="bsr-artist">
                            ${this.state.artist}
                        </div>

                    </div>

                    <button
                        id="bsrPlay"
                        class="bsr-btn bsr-play"
                        type="button"
                    >
                        ▶
                    </button>

                    <button
                        id="bsrOpen"
                        class="bsr-btn bsr-open"
                        type="button"
                    >
                        OPEN
                    </button>

                    <button
                        id="bsrSupport"
                        class="bsr-btn bsr-support"
                        type="button"
                    >
                        SUPPORT
                    </button>

                    <button
                        id="bsrAbout"
                        class="bsr-btn bsr-about"
                        type="button"
                    >
                        ABOUT
                    </button>

                </div>

            </div>

        `;
    }

    attachEvents() {

        document
            .getElementById("bsrOpen")
            ?.addEventListener(
                "click",
                () => {
                    window.location.href =
                        "/radio/";
                }
            );

        document
            .getElementById("bsrAbout")
            ?.addEventListener(
                "click",
                () => {
                    window.location.href =
                        "/pages/about.html";
                }
            );

        document
            .getElementById("bsrSupport")
            ?.addEventListener(
                "click",
                () => {
                    window.location.href =
                        "/pages/support.html";
                }
            );

        document
            .getElementById("bsrPlay")
            ?.addEventListener(
                "click",
                () => {

                    window.dispatchEvent(

                        new CustomEvent(
                            "radio:widgetPlay"
                        )

                    );

                }
            );

    }

    async loadData() {

        /*
        Worker Call Later

        /api/radio/current

        */

        setTimeout(() => {

            this.state.song =
                "Current Song";

            this.state.artist =
                "Current Artist";

            this.update();

        }, 1000);

    }

    update() {

        const song =
            document.getElementById(
                "bsrSong"
            );

        const artist =
            document.getElementById(
                "bsrArtist"
            );

        if (song) {
            song.textContent =
                this.state.song;
        }

        if (artist) {
            artist.textContent =
                this.state.artist;
        }

    }

}

window.BoardwalkRadioWidget =
    BoardwalkRadioWidget;

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const widget =
            document.getElementById(
                "boardwalk-radio-widget"
            );

        if (widget) {

            new BoardwalkRadioWidget(
                "boardwalk-radio-widget"
            );

        }

    }
);
