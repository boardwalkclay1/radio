class BoardwalkRadioWidget {
    constructor() {
        this.container = document.getElementById('boardwalk-radio-widget');

        if (!this.container) return;

        this.baseURL = 'https://skateradio.app';

        this.state = {
            song: 'BOARDWALK SKATE RADIO',
            artist: 'Keep It Simple. Keep It Rolling.',
            playing: false
        };

        this.audio = null;
        this.connectedAudio = null;

        this.build();
        this.bindEvents();
        this.startTicker();
    }

    build() {
        this.container.innerHTML = `
            <div class="bsr-widget">

                <img
                    src="${this.baseURL}/img/icons/jukeboxs.jpg"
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
                    class="bsr-button bsr-play paused"
                    aria-label="Play Radio"
                    title="Play Radio"
                    aria-pressed="false"
                ></button>

                <button
                    type="button"
                    class="bsr-button bsr-menu"
                    aria-label="Open Menu"
                    title="Open Menu"
                    aria-expanded="false"
                    aria-controls="radioDrawer"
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

                <!-- LARGE LEFT BUTTON - SHARE -->

                <button
                    type="button"
                    class="bsr-button bsr-large-one"
                    aria-label="Share Boardwalk Skate Radio"
                    title="Share Radio"
                ></button>

                <!-- LARGE RIGHT BUTTON - JUKEBOX -->

                <button
                    type="button"
                    class="bsr-button bsr-large-two"
                    aria-label="Open Jukebox"
                    title="Jukebox"
                ></button>

            </div>
        `;

        this.widget = this.container.querySelector('.bsr-widget');
        this.playButton = this.container.querySelector('.bsr-play');
        this.menuButton = this.container.querySelector('.bsr-menu');
    }

    bindEvents() {
        const bind = (selector, handler) => {
            this.container
                .querySelector(selector)
                ?.addEventListener('click', handler);
        };

        // SUPPORT
        bind('.bsr-support', () => {
            window.location.href =
                `${this.baseURL}/pages/support.html`;
        });

        // ABOUT
        bind('.bsr-about', () => {
            window.location.href =
                `${this.baseURL}/pages/about.html`;
        });

        // OPEN RADIO
        bind('.bsr-radio', () => {
            window.location.href = this.baseURL + '/';
        });

        // PLAY / PAUSE
        bind('.bsr-play', () => {
            this.togglePlay();
        });

        // MENU - CONNECT TO RADIO MENU JS
        bind('.bsr-menu', () => {
            window.dispatchEvent(
                new CustomEvent('radio:toggle-menu')
            );
        });

        // SHARE
        bind('.bsr-large-one', () => {
            this.shareRadio();
        });

        // JUKEBOX
        bind('.bsr-large-two', () => {
            window.location.href =
                `${this.baseURL}/pages/jukebox.html`;
        });

        // CONNECT EXISTING RADIO AUDIO
        if (window.radio?.audio) {
            this.connectAudioEvents(window.radio.audio);
        }

        window.addEventListener('radio:ready', () => {
            if (window.radio?.audio) {
                this.connectAudioEvents(window.radio.audio);
            }
        });

        // MENU STATE
        window.addEventListener('radio:menu-open', () => {
            this.menuButton?.setAttribute(
                'aria-expanded',
                'true'
            );
        });

        window.addEventListener('radio:menu-close', () => {
            this.menuButton?.setAttribute(
                'aria-expanded',
                'false'
            );
        });
    }

    // SHARE RADIO

    async shareRadio() {
        const shareData = {
            title: 'Boardwalk Skate Radio',
            text: 'Listen to Boardwalk Skate Radio!',
            url: this.baseURL
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error.name === 'AbortError') return;

                console.warn('Sharing unavailable:', error);
            }
        }

        try {
            await navigator.clipboard.writeText(shareData.url);
            alert('Radio link copied!');
        } catch (error) {
            window.prompt(
                'Copy the radio link:',
                shareData.url
            );
        }
    }

    // RADIO AUDIO

    getAudio() {
        if (window.radio?.audio) {
            return window.radio.audio;
        }

        if (!this.audio) {
            this.audio = new Audio(
                'https://streaming.live365.com/a50095'
            );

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
                console.error('Radio playback failed:', error);
                this.setPlaying(false);
            }
        } else {
            audio.pause();
            this.setPlaying(false);
        }
    }

    connectAudioEvents(audio) {
        if (this.connectedAudio === audio) return;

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
        this.state.playing = playing;

        if (!this.playButton) return;

        this.playButton.classList.toggle(
            'playing',
            playing
        );

        this.playButton.classList.toggle(
            'paused',
            !playing
        );

        this.playButton.setAttribute(
            'aria-pressed',
            String(playing)
        );

        this.playButton.setAttribute(
            'aria-label',
            playing ? 'Pause Radio' : 'Play Radio'
        );

        this.playButton.title =
            playing ? 'Pause Radio' : 'Play Radio';
    }

    // RADIO DISPLAY

    updateSong(song, artist) {
        const songElement =
            this.container.querySelector('#bsrSong');

        const artistElement =
            this.container.querySelector('#bsrArtist');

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

    // CLEANUP

    destroy() {
        if (this.audio) {
            this.audio.pause();
            this.audio.src = '';
            this.audio = null;
        }

        this.container.replaceChildren();
        delete this.container.dataset.bsrInitialized;

        if (window.boardwalkRadioWidget === this) {
            delete window.boardwalkRadioWidget;
        }
    }
}

window.BoardwalkRadioWidget = BoardwalkRadioWidget;

// INITIALIZE

function initializeBoardwalkRadioWidget() {
    const container = document.getElementById(
        'boardwalk-radio-widget'
    );

    if (!container || container.dataset.bsrInitialized) {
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
