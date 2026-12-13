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
        this.bindEvents();

    }

    build() {

        this.container.innerHTML = `

            <div class="bsr-widget">

                <img
                    src="/img/icons/boombox-widget.jpg"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                >

                <!-- TOP DISPLAY -->

                <div class="bsr-screen">

                    <div class="bsr-live">
                        ● LIVE
                    </div>

                    <div
                        class="bsr-song"
                        id="bsrSong"
                    >
                        BOARDWALK SKATE RADIO
                    </div>

                    <div
                        class="bsr-artist"
                        id="bsrArtist"
                    >
                        Keep It Simple. Keep It Rolling.
                    </div>

                </div>

                <!-- LIVE365 SCREEN -->

                <div class="bsr-player">

                    <iframe
                        src="https://live365.com/embeds/v1/player/a50095?s=md&m=dark&c=mp3"
                        title="Boardwalk Skate Radio"
                        loading="lazy"
                        allow="autoplay"
                    ></iframe>

                </div>

                <!-- BOOMBOX BUTTONS -->

                <button
                    class="bsr-button bsr-about"
                    aria-label="About"
                ></button>

                <button
                    class="bsr-button bsr-support"
                    aria-label="Support"
                ></button>

                <button
                    class="bsr-button bsr-jukebox"
                    aria-label="Jukebox"
                ></button>

                <button
                    class="bsr-button bsr-uses"
                    aria-label="Ways To Listen"
                ></button>

                <button
                    class="bsr-button bsr-radio"
                    aria-label="Open Radio"
                ></button>

                <!-- KNOBS -->

                <button
                    class="bsr-volume"
                    aria-label="Volume"
                ></button>

                <button
                    class="bsr-menu"
                    aria-label="Menu"
                ></button>

            </div>

        `;

    }

    bindEvents() {

        const about =
            document.querySelector(
                '.bsr-about'
            );

        const support =
            document.querySelector(
                '.bsr-support'
            );

        const jukebox =
            document.querySelector(
                '.bsr-jukebox'
            );

        const uses =
            document.querySelector(
                '.bsr-uses'
            );

        const radio =
            document.querySelector(
                '.bsr-radio'
            );

        const menu =
            document.querySelector(
                '.bsr-menu'
            );

        about?.addEventListener(
            'click',
            () => {
                window.location.href =
                    '/pages/about.html';
            }
        );

        support?.addEventListener(
            'click',
            () => {
                window.location.href =
                    '/pages/support.html';
            }
        );

        jukebox?.addEventListener(
            'click',
            () => {
                window.location.href =
                    '/pages/jukebox.html';
            }
        );

        uses?.addEventListener(
            'click',
            () => {
                window.location.href =
                    '/pages/uses.html';
            }
        );

        radio?.addEventListener(
            'click',
            () => {
                window.location.href =
                    '/radio/';
            }
        );

        menu?.addEventListener(
            'click',
            () => {

                window.dispatchEvent(

                    new CustomEvent(
                        'radio:toggle-menu'
                    )

                );

            }
        );

    }

}

new BoardwalkRadioWidget();
