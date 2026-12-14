class BoardwalkRadioWidget {

    constructor() {

        this.container =
            document.getElementById(
                'boardwalk-radio-widget'
            );

        if (!this.container) {
            return;
        }

        this.state = {
            song: 'BOARDWALK SKATE RADIO',
            artist: 'Keep It Simple. Keep It Rolling.'
        };

        this.build();
        this.bindEvents();
        this.startTicker();
    }

    build() {

        this.container.innerHTML = `

            <div class="bsr-widget">

                <img
                    src="/img/icons/boombox-widgets.jpg"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                >

                <div class="bsr-screen">

                    <div class="bsr-live">

                        ● LIVE

                    </div>

                    <div
                        class="bsr-song"
                        id="bsrSong"
                    >

                        ${this.state.song}

                    </div>

                    <div
                        class="bsr-artist"
                        id="bsrArtist"
                    >

                        ${this.state.artist}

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

                <!-- Button Strip -->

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

                <!-- Knobs -->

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

        document
            .querySelector('.bsr-about')
            ?.addEventListener(
                'click',
                () => {
                    window.location.href =
                        '/pages/about.html';
                }
            );

        document
            .querySelector('.bsr-support')
            ?.addEventListener(
                'click',
                () => {
                    window.location.href =
                        '/pages/support.html';
                }
            );

        document
            .querySelector('.bsr-jukebox')
            ?.addEventListener(
                'click',
                () => {
                    window.location.href =
                        '/pages/jukebox.html';
                }
            );

        document
            .querySelector('.bsr-uses')
            ?.addEventListener(
                'click',
                () => {
                    window.location.href =
                        '/pages/uses.html';
                }
            );

        document
            .querySelector('.bsr-radio')
            ?.addEventListener(
                'click',
                () => {
                    window.location.href =
                        '/radio/';
                }
            );

        document
            .querySelector('.bsr-menu')
            ?.addEventListener(
                'click',
                () => {

                    window.dispatchEvent(

                        new CustomEvent(
                            'radio:toggle-menu'
                        )

                    );

                }
            );

        document
            .querySelector('.bsr-volume')
            ?.addEventListener(
                'click',
                () => {

                    alert(
                        'Volume controls coming soon.'
                    );

                }
            );

    }

    updateSong(song, artist) {

        const songElement =
            document.getElementById(
                'bsrSong'
            );

        const artistElement =
            document.getElementById(
                'bsrArtist'
            );

        if (songElement) {
            songElement.textContent = song;
        }

        if (artistElement) {
            artistElement.textContent = artist;
        }

    }

    startTicker() {

        /*
        Future Now Playing API

        fetch('/api/now-playing')

        then:

        this.updateSong(
            data.song,
            data.artist
        );

        */

    }

}

window.BoardwalkRadioWidget =
    BoardwalkRadioWidget;

document.addEventListener(
    'DOMContentLoaded',
    () => {

        new BoardwalkRadioWidget();

    }
);
