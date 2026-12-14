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

        // LARGE LEFT BUTTON - SHARE
        bind('.bsr-large-one', () => {
            this.shareRadio();
        });

        // LARGE RIGHT BUTTON - JUKEBOX
        bind('.bsr-large-two', () => {
            window.location.href = '/pages/jukebox.html';
        });

        // KEEP BUTTON STATE SYNCED WITH RADIO
        if (window.radio?.audio) {
            this.connectAudioEvents(window.radio.audio);
        }

        window.addEventListener('radio:ready', () => {
            if (window.radio?.audio) {
                this.connectAudioEvents(window.radio.audio);
            }
        });
    }

    async shareRadio() {
        const shareData = {
            title: 'Boardwalk Skate Radio',
            text: 'Listen to Boardwalk Skate Radio!',
            url: 'https://skateradio.app'
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error.name === 'AbortError') return;

                console.warn('Share unavailable:', error);
            }
        }

        try {
            await navigator.clipboard.writeText(shareData.url);
            alert('Radio link copied!');
        } catch (error) {
            const input = document.createElement('textarea');

            input.value = shareData.url;
            input.style.position = 'fixed';
            input.style.opacity = '0';

            document.body.appendChild(input);

            input.select();

            const copied = document.execCommand('copy');

            input.remove();

            if (copied) {
                alert('Radio link copied!');
            } else {
                window.prompt('Copy the radio link:', shareData.url);
            }
        }
    }

    togglePlay() {
        const radio = window.radio;

        if (!radio?.audio) {
            console.warn(
                'BSR Widget: No controllable radio audio instance found.'
            );
            return;
        }

        if (radio.audio.paused) {
            radio.audio.play()
                .then(() => {
                    this.setPlaying(true);
                })
                .catch(error => {
                    console.error('Radio playback failed:', error);
                    this.setPlaying(false);
                });
        } else {
            radio.audio.pause();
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

        this.playButton.title = playing
            ? 'Pause Radio'
            : 'Play Radio';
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
