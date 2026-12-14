class BoardwalkRadioWidget {
    constructor() {
        this.container = document.getElementById('boardwalk-radio-widget');

        if (!this.container) return;

        this.state = {
            song: 'BOARDWALK SKATE RADIO',
            artist: 'Keep It Simple. Keep It Rolling.',
            playing: false
        };

        this.build();
        this.bindEvents();
        this.startTicker();
    }

    build() {
        this.container.innerHTML = `
            <div class="bsr-widget">

                <img
                    src="/img/icons/jukeboxs.jpg"
                    alt="Boardwalk Skate Radio"
                    class="bsr-boombox"
                    draggable="false"
                >

                <!-- GREEN RADIO DISPLAY -->

                <div class="bsr-screen">

                    <div class="bsr-live">
                        ● LIVE
                    </div>

                    <div class="bsr-song" id="bsrSong">
                        ${this.state.song}
                    </div>

                    <div class="bsr-artist" id="bsrArtist">
                        ${this.state.artist}
                    </div>

                </div>

                <!-- FIVE SMALL BUTTONS -->

                <button
                    type="button"
                    class="bsr-button bsr-support"
                    aria-label="Support"
                    title="Support"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-about"
                    aria-label="About"
                    title="About"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-radio"
                    aria-label="Open Radio"
                    title="Open Radio"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-play"
                    aria-label="Play Radio"
                    title="Play Radio"
                    aria-pressed="false"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-menu"
                    aria-label="Open Menu"
                    title="Open Menu"
                ></button>

                <!-- LIVE365 PLAYER -->

                <div class="bsr-player">

                    <iframe
                        src="https://live365.com/embeds/v1/player/a50095?s=md&amp;m=dark&amp;c=mp3"
                        title="Boardwalk Skate Radio Live365 Player"
                        loading="lazy"
                        allow="autoplay"
                    ></iframe>

                </div>

                <!-- TWO LARGE BOTTOM BUTTONS -->

                <button
                    type="button"
                    class="bsr-button bsr-large-one"
                    aria-label="Large Button One"
                    title="Large Button One"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-large-two"
                    aria-label="Large Button Two"
                    title="Large Button Two"
                ></button>

            </div>
        `;

        this.widget = this.container.querySelector('.bsr-widget');
        this.playButton = this.container.querySelector('.bsr-play');
    }

    bindEvents() {
        const bind = (selector, handler) => {
            this.container
                .querySelector(selector)
                ?.addEventListener('click', handler);
        };

        // SUPPORT
        bind('.bsr-support', () => {
            window.location.href = '/pages/support.html';
        });

        // ABOUT
        bind('.bsr-about', () => {
            window.location.href = '/pages/about.html';
        });

        // OPEN RADIO
        bind('.bsr-radio', () => {
            window.location.href = '/';
        });

        // PLAY / PAUSE
        bind('.bsr-play', () => {
            this.togglePlay();
        });

        // MENU
        bind('.bsr-menu', () => {
            window.dispatchEvent(
                new CustomEvent('radio:toggle-menu')
            );
        });

        // LARGE BOTTOM BUTTONS
        // Functions can be assigned when their purpose is decided.
        bind('.bsr-large-one', () => {
            window.dispatchEvent(
                new CustomEvent('bsr:large-button-one')
            );
        });

        bind('.bsr-large-two', () => {
            window.dispatchEvent(
                new CustomEvent('bsr:large-button-two')
            );
        });
    }

    togglePlay() {
        const radio = window.radio;

        if (radio?.audio) {
            if (radio.audio.paused) {
                radio.audio.play()
                    .then(() => this.setPlaying(true))
                    .catch(error => {
                        console.error('Radio playback failed:', error);
                        this.setPlaying(false);
                    });
            } else {
                radio.audio.pause();
                this.setPlaying(false);
            }

            return;
        }

        // Live365 iframe playback cannot be controlled
        // directly through this button.
        console.warn(
            'BSR Widget: No controllable radio audio instance found.'
        );
    }

    setPlaying(playing) {
        this.state.playing = playing;

        if (!this.playButton) return;

        this.playButton.classList.toggle('playing', playing);
        this.playButton.classList.toggle('paused', !playing);

        this.playButton.setAttribute(
            'aria-pressed',
            String(playing)
        );

        this.playButton.setAttribute(
            'aria-label',
            playing ? 'Pause Radio' : 'Play Radio'
        );

        this.playButton.title = playing ? 'Pause Radio' : 'Play Radio';
    }

    updateSong(song, artist) {
        const songElement = this.container.querySelector('#bsrSong');
        const artistElement = this.container.querySelector('#bsrArtist');

        if (songElement) {
            songElement.textContent = song;
        }

        if (artistElement) {
            artistElement.textContent = artist;
        }
    }

    startTicker() {
        // Reserved for future Live365 now-playing metadata.
    }
}

window.BoardwalkRadioWidget = BoardwalkRadioWidget;

function initializeBoardwalkRadioWidget() {
    const container = document.getElementById('boardwalk-radio-widget');

    if (!container || container.dataset.bsrInitialized) return;

    container.dataset.bsrInitialized = 'true';

    window.boardwalkRadioWidget = new BoardwalkRadioWidget();
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeBoardwalkRadioWidget,
        { once: true }
    );
} else {
    initializeBoardwalkRadioWidget();
}
