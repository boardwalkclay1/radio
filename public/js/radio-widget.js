/* ============================================
   BOARDWALK SKATE RADIO
   BOOMBOX RADIO WIDGET
============================================ */

class BoardwalkRadioWidget {
    constructor() {
        this.container = document.getElementById(
            'boardwalk-radio-widget'
        );

        if (!this.container) return;

        this.state = {
            song: 'BOARDWALK SKATE RADIO',
            artist: 'Keep It Simple. Keep It Rolling.',
            playing: false
        };

        this.audio = null;
        this.connectedAudio = null;

        this.streamURL = 'https://streaming.live365.com/a50095';

        this.playerURL =
            'https://live365.com/embeds/v1/player/a50095?s=md&m=dark&c=mp3';

        this.build();
        this.bindEvents();
        this.startTicker();
    }

    /* =====================================
       BUILD WIDGET
    ===================================== */

    build() {
        this.container.innerHTML = `
            <div class="bsr-widget">

                <!-- BOOMBOX IMAGE -->

                <img
                    src="/img/icons/juky.jpg"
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
                        BOARDWALK SKATE RADIO
                    </div>

                    <div class="bsr-artist" id="bsrArtist">
                        Keep It Simple. Keep It Rolling.
                    </div>

                </div>

                <!-- BUTTON 1: SUPPORT -->

                <button
                    type="button"
                    class="bsr-button bsr-support"
                    aria-label="Support Boardwalk Skate Radio"
                    title="Support"
                ></button>

                <!-- BUTTON 2: ABOUT -->

                <button
                    type="button"
                    class="bsr-button bsr-about"
                    aria-label="About Boardwalk Skate Radio"
                    title="About"
                ></button>

                <!-- BUTTON 3: OPEN RADIO -->

                <button
                    type="button"
                    class="bsr-button bsr-radio"
                    aria-label="Open Radio Homepage"
                    title="Open Radio"
                ></button>

                <!-- BUTTON 4: PLAY / PAUSE -->

                <button
                    type="button"
                    class="bsr-button bsr-play paused"
                    aria-label="Play Radio"
                    title="Play Radio"
                    aria-pressed="false"
                ></button>

                <!-- BUTTON 5: MENU -->

                <button
                    type="button"
                    class="bsr-button bsr-menu"
                    aria-label="Open Radio Menu"
                    title="Open Menu"
                    aria-expanded="false"
                ></button>

                <!-- LIVE365 PLAYER -->

                <div class="bsr-player">

                    <iframe
                        src="${this.playerURL.replace(/&/g, '&amp;')}"
                        title="Boardwalk Skate Radio Live365 Player"
                        loading="lazy"
                        allow="autoplay"
                        referrerpolicy="strict-origin-when-cross-origin"
                    ></iframe>

                </div>

                <!-- LARGE LEFT BUTTON: SHARE -->

                <button
                    type="button"
                    class="bsr-button bsr-large-one"
                    aria-label="Share Boardwalk Skate Radio"
                    title="Share Radio"
                ></button>

                <!-- LARGE RIGHT BUTTON: JUKEBOX -->

                <button
                    type="button"
                    class="bsr-button bsr-large-two"
                    aria-label="Open Boardwalk Jukebox"
                    title="Jukebox"
                ></button>

            </div>
        `;

        this.widget = this.container.querySelector(
            '.bsr-widget'
        );

        this.playButton = this.container.querySelector(
            '.bsr-play'
        );

        this.menuButton = this.container.querySelector(
            '.bsr-menu'
        );

        this.songElement = this.container.querySelector(
            '#bsrSong'
        );

        this.artistElement = this.container.querySelector(
            '#bsrArtist'
        );
    }

    /* =====================================
       BUTTON EVENTS
    ===================================== */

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

        // RADIO HOMEPAGE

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

        // SHARE
        // Handled by /js/radio-share.js

        bind('.bsr-large-one', () => {
            window.dispatchEvent(
                new CustomEvent('radio:share')
            );
        });

        // JUKEBOX

        bind('.bsr-large-two', () => {
            window.location.href = '/jukebox/index.html';
        });

        // EXISTING RADIO AUDIO

        if (window.radio?.audio) {
            this.connectAudioEvents(window.radio.audio);
        }

        this.handleRadioReady = () => {
            if (window.radio?.audio) {
                this.connectAudioEvents(window.radio.audio);
            }
        };

        window.addEventListener(
            'radio:ready',
            this.handleRadioReady
        );

        // MENU STATE

        this.handleMenuOpen = () => {
            this.menuButton?.setAttribute(
                'aria-expanded',
                'true'
            );
        };

        this.handleMenuClose = () => {
            this.menuButton?.setAttribute(
                'aria-expanded',
                'false'
            );
        };

        window.addEventListener(
            'radio:menu-open',
            this.handleMenuOpen
        );

        window.addEventListener(
            'radio:menu-close',
            this.handleMenuClose
        );
    }

    /* =====================================
       RADIO AUDIO
    ===================================== */

    getAudio() {
        // Reuse the existing radio audio player
        // when one is available.

        if (window.radio?.audio) {
            return window.radio.audio;
        }

        // Otherwise create one shared audio
        // element for this widget.

        if (!this.audio) {
            this.audio = new Audio(this.streamURL);

            this.audio.preload = 'none';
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
                console.error(
                    'Boardwalk Skate Radio playback failed:',
                    error
                );

                this.setPlaying(false);
            }

        } else {
            audio.pause();
            this.setPlaying(false);
        }
    }

    /* =====================================
       AUDIO EVENTS
    ===================================== */

    connectAudioEvents(audio) {
        if (!audio || this.connectedAudio === audio) {
            return;
        }

        this.connectedAudio = audio;

        audio.addEventListener('play', () => {
            this.setPlaying(true);
        });

        audio.addEventListener('pause', () => {
            this.setPlaying(false);
        });

        audio.addEventListener('ended', () => {
            this.setPlaying(false);
        });

        audio.addEventListener('error', () => {
            this.setPlaying(false);
        });

        this.setPlaying(!audio.paused);
    }

    /* =====================================
       PLAY BUTTON STATE
    ===================================== */

    setPlaying(playing) {
        this.state.playing = Boolean(playing);

        if (!this.playButton) return;

        this.playButton.classList.toggle(
            'playing',
            this.state.playing
        );

        this.playButton.classList.toggle(
            'paused',
            !this.state.playing
        );

        this.playButton.setAttribute(
            'aria-pressed',
            String(this.state.playing)
        );

        this.playButton.setAttribute(
            'aria-label',
            this.state.playing
                ? 'Pause Radio'
                : 'Play Radio'
        );

        this.playButton.title = this.state.playing
            ? 'Pause Radio'
            : 'Play Radio';
    }

    /* =====================================
       RADIO DISPLAY
    ===================================== */

    updateSong(song, artist) {
        this.state.song =
            song || 'BOARDWALK SKATE RADIO';

        this.state.artist =
            artist || 'Keep It Simple. Keep It Rolling.';

        if (this.songElement) {
            this.songElement.textContent = this.state.song;
        }

        if (this.artistElement) {
            this.artistElement.textContent = this.state.artist;
        }
    }

    /* =====================================
       NOW PLAYING TICKER
    ===================================== */

    startTicker() {
        // Reserved for Live365 now-playing metadata.
        // No unnecessary polling until the metadata
        // source is connected.
    }

    /* =====================================
       CLEANUP
    ===================================== */

    destroy() {
        // Only stop audio created by this widget.
        // Never destroy the main radio's audio.

        if (this.audio) {
            this.audio.pause();
            this.audio.removeAttribute('src');
            this.audio.load();
            this.audio = null;
        }

        window.removeEventListener(
            'radio:ready',
            this.handleRadioReady
        );

        window.removeEventListener(
            'radio:menu-open',
            this.handleMenuOpen
        );

        window.removeEventListener(
            'radio:menu-close',
            this.handleMenuClose
        );

        this.connectedAudio = null;

        this.container.replaceChildren();

        delete this.container.dataset.bsrInitialized;

        if (window.boardwalkRadioWidget === this) {
            delete window.boardwalkRadioWidget;
        }
    }
}

/* ============================================
   GLOBAL ACCESS
============================================ */

window.BoardwalkRadioWidget = BoardwalkRadioWidget;

/* ============================================
   INITIALIZATION
============================================ */

function initializeBoardwalkRadioWidget() {
    const container = document.getElementById(
        'boardwalk-radio-widget'
    );

    if (
        !container ||
        container.dataset.bsrInitialized === 'true'
    ) {
        return;
    }

    container.dataset.bsrInitialized = 'true';

    window.boardwalkRadioWidget =
        new BoardwalkRadioWidget();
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
