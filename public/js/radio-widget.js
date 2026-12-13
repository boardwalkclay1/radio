class BoardwalkRadioWidget {

    constructor() {

        this.container =
            document.getElementById(
                'boardwalk-radio-widget'
            );

        if (!this.container) {
            return;
        }

        this.build();

    }

    build() {

        this.container.innerHTML = `

            <div class="bsr-widget">

                <img
                    src="/img/icons/boombox-widget.jpg"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                >

                <div class="bsr-screen">

                    <div class="bsr-live">
                        ● LIVE
                    </div>

                    <div class="bsr-song">

                        BOARDWALK
                        SKATE RADIO

                    </div>

                    <div class="bsr-artist">

                        Keep It Simple.
                        Keep It Rolling.

                    </div>

                </div>

                <div class="bsr-player">

                    <iframe
                        src="https://live365.com/embeds/v1/player/a50095?s=md&m=dark&c=mp3"
                        title="Boardwalk Skate Radio"
                        loading="lazy"
                        allow="autoplay"
                    ></iframe>

                </div>

                <button
                    class="bsr-button bsr-about"
                    onclick="location.href='/pages/about.html'"
                >
                    ABOUT
                </button>

                <button
                    class="bsr-button bsr-support"
                    onclick="location.href='/pages/support.html'"
                >
                    SUPPORT
                </button>

                <button
                    class="bsr-button bsr-radio"
                    onclick="location.href='/radio/'"
                >
                    OPEN RADIO
                </button>

            </div>

        `;

    }

}

new BoardwalkRadioWidget();
