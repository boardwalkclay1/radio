/* ============================================
   BOARDWALK SKATE RADIO
   BOOMBOX RADIO WIDGET
============================================ */

class BoardwalkRadioWidget {
    constructor() {
        if (window.boardwalkRadioWidget) {
            return window.boardwalkRadioWidget;
        }

        this.container = document.getElementById(
            'boardwalk-radio-widget'
        );

        if (!this.container) return;

        this.state = {
            song: 'BOARDWALK SKATE RADIO',
            artist: 'Keep It Simple. Keep It Rolling.',
            playing: false,
            fullVideo: false
        };

        this.audio = null;
        this.connectedAudio = null;

        this.streamURL =
            'https://streaming.live365.com/a50095';

        this.playerURL =
            'https://live365.com/embeds/v1/player/a50095?s=md&m=dark&c=mp3';

        this.build();
        this.bindEvents();
        this.startTicker();

        window.boardwalkRadioWidget = this;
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

                <!-- SUPPORT -->

                <button
                    type="button"
                    class="bsr-button bsr-support"
                    aria-label="Support Boardwalk Skate Radio"
                    title="Support"
                ></button>

                <!-- ABOUT -->

                <button
                    type="button"
                    class="bsr-button bsr-about"
                    aria-label="About Boardwalk Skate Radio"
                    title="About"
                ></button>

                <!-- RADIO HOMEPAGE -->

                <button
                    type="button"
                    class="bsr-button bsr-radio"
                    aria-label="Open Radio Homepage"
                    title="Open Radio"
                ></button>

                <!-- PLAY / PAUSE -->

                <button
                    type="button"
                    class="bsr-button bsr-play paused"
                    aria-label="Play Radio"
                    title="Play Radio"
                    aria-pressed="false"
                ></button>

                <!-- MENU -->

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

                <!-- SHARE -->

                <button
                    type="button"
                    class="bsr-button bsr-large-one"
                    aria-label="Share Boardwalk Skate Radio"
                    title="Share Radio"
                ></button>

                <!-- JUKEBOX -->

                <button
                    type="button"
                    class="bsr-button bsr-large-two"
                    aria-label="Open Boardwalk Jukebox"
                    title="Jukebox"
                ></button>

                <!-- VISUALS: TOP-RIGHT ICON -->

                <button
                    type="button"
                    class="bsr-visuals-toggle"
                    aria-label="Watch Full Video"
                    aria-pressed="false"
                    title="Full Video"
                >
                    <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        focusable="false"
                    >
                        <path
                            d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                </button>

            </div>
        `;

        this.widget = this.container.querySelector('.bsr-widget');
        this.playButton = this.container.querySelector('.bsr-play');
        this.menuButton = this.container.querySelector('.bsr-menu');
        this.visualButton = this.container.querySelector(
            '.bsr-visuals-toggle'
        );
        this.songElement = this.container.querySelector('#bsrSong');
        this.artistElement = this.container.querySelector('#bsrArtist');

        this.restoreButton = document.createElement('button');
        this.restoreButton.type = 'button';
        this.restoreButton.className = 'bsr-mini-restore';
        this.restoreButton.setAttribute(
            'aria-label',
            'Restore Boardwalk Skate Radio'
        );
        this.restoreButton.title = 'Show Radio';

        const image = document.createElement('img');
        image.src = '/img/icons/juky.jpg';
        image.alt = '';
        image.draggable = false;

        this.restoreButton.appendChild(image);
        this.container.appendChild(this.restoreButton);

        this.installModeStyles();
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

        bind('.bsr-support', () => {
            window.location.href = '/pages/support.html';
        });

        bind('.bsr-about', () => {
            window.location.href = '/pages/about.html';
        });

        bind('.bsr-radio', () => {
            window.location.href = '/';
        });

        bind('.bsr-play', () => {
            this.togglePlay();
        });

        bind('.bsr-menu', () => {
            window.dispatchEvent(
                new CustomEvent('radio:toggle-menu')
            );
        });

        bind('.bsr-large-one', () => {
            window.dispatchEvent(
                new CustomEvent('radio:share')
            );
        });

        bind('.bsr-large-two', () => {
            window.location.href = '/jukebox/index.html';
        });

        bind('.bsr-visuals-toggle', () => {
            this.setFullVideo(true);
        });

        this.restoreButton.addEventListener('click', () => {
            this.setFullVideo(false);
        });

        this.handleVisualToggle = () => {
            this.setFullVideo(!this.state.fullVideo);
        };

        window.addEventListener(
            'radio:toggle-visuals',
            this.handleVisualToggle
        );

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
       FULL VIDEO MODE
    ===================================== */

    setFullVideo(enabled) {
        this.state.fullVideo = Boolean(enabled);

        document.body.classList.toggle(
            'bsr-full-video-mode',
            this.state.fullVideo
        );

        this.container.classList.toggle(
            'bsr-widget-mini',
            this.state.fullVideo
        );

        this.visualButton.setAttribute(
            'aria-pressed',
            String(this.state.fullVideo)
        );

        this.restoreButton.hidden = !this.state.fullVideo;

        window.dispatchEvent(
            new CustomEvent('radio:visual-mode', {
                detail: {
                    fullVideo: this.state.fullVideo
                }
            })
        );
    }

    /* =====================================
       MODE STYLES
    ===================================== */

    installModeStyles() {
        if (document.getElementById('bsr-widget-mode-styles')) {
            return;
        }

        const style = document.createElement('style');
        style.id = 'bsr-widget-mode-styles';

        style.textContent = `
            .bsr-widget {
                position: relative;
            }

            #boardwalk-radio-widget .bsr-visuals-toggle {
                position: absolute !important;
                top: 8% !important;
                right: 8% !important;
                left: auto !important;

                width: clamp(28px, 5%, 46px) !important;
                height: auto !important;
                aspect-ratio: 1 / 1;

                display: grid;
                place-items: center;

                padding: 5px !important;
                margin: 0 !important;

                border: 2px solid #b7ff68;
                border-radius: 6px;

                background: rgba(8, 20, 29, .9);
                color: #b7ff68;

                cursor: pointer;
                z-index: 1200;
            }

            .bsr-visuals-toggle svg {
                width: 100%;
                height: 100%;
                display: block;
            }

            .bsr-visuals-toggle:hover {
                background: #b7ff68 !important;
                color: #08141d !important;
            }

            #boardwalk-radio-widget .bsr-mini-restore {
                display: none;
            }

            body.bsr-full-video-mode
            #boardwalk-radio-widget {
                position: fixed !important;
                top: auto !important;
                left: auto !important;
                right: 14px !important;
                bottom: 14px !important;

                width: min(260px, 42vw) !important;
                max-width: 260px !important;

                margin: 0 !important;
                z-index: 9999 !important;
            }

            body.bsr-full-video-mode
            #boardwalk-radio-widget .bsr-widget {
                display: none !important;
            }

            body.bsr-full-video-mode
            #boardwalk-radio-widget .bsr-mini-restore {
                display: block;
                width: 100%;
                padding: 0;
                border: 2px solid #b7ff68;
                border-radius: 12px;
                overflow: hidden;
                background: #08141d;
                cursor: pointer;
                box-shadow: 0 0 22px rgba(0,0,0,.6);
            }

            .bsr-mini-restore img {
                display: block;
                width: 100%;
                height: auto;
                pointer-events: none;
            }

            body.bsr-full-video-mode #radioClock {
                visibility: hidden;
            }

            @media (max-width: 600px) {
                body.bsr-full-video-mode
                #boardwalk-radio-widget {
                    width: min(170px, 45vw) !important;
                    right: 8px !important;
                    bottom: 8px !important;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* =====================================
       RADIO AUDIO
    ===================================== */

    getAudio() {
        if (window.radio?.audio) {
            return window.radio.audio;
        }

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
                    'Boardwalk radio playback failed:',
                    error
                );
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
            this.state.playing ? 'Pause Radio' : 'Play Radio'
        );

        this.playButton.title = this.state.playing
            ? 'Pause Radio'
            : 'Play Radio';
    }

    /* =====================================
       RADIO DISPLAY
    ===================================== */

    updateSong(song, artist) {
        this.state.song = song || 'BOARDWALK SKATE RADIO';
        this.state.artist =
            artist || 'Keep It Simple. Keep It Rolling.';

        if (this.songElement) {
            this.songElement.textContent = this.state.song;
        }

        if (this.artistElement) {
            this.artistElement.textContent = this.state.artist;
        }
    }

    startTicker() {
        // Reserved for Live365 now-playing metadata.
    }

    /* =====================================
       CLEANUP
    ===================================== */

    destroy() {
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

        window.removeEventListener(
            'radio:toggle-visuals',
            this.handleVisualToggle
        );

        document.body.classList.remove(
            'bsr-full-video-mode'
        );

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
