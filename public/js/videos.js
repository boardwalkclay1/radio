class RadioVideos {
    constructor() {
        this.baseURL =
            'https://github.com/boardwalkclay1/boardwalkclay/releases/download/longboard/';

        this.videos = [
            'Black-underwear.mov',
            'Blazin.mp4',
            'Butterflies.mp4',
            'Dancin.mp4',
            'Make-it-Last.mp4',
            'Sky-Limit.mp4',
            'Sunday-Morning.mp4',
            'Understand.mp4',
            'Yatchy.mp4'
        ];

        this.playlist = [];
        this.currentIndex = 0;
        this.video = null;
        this.container = null;
        this.shuffle = true;

        this.init();
    }

    // ==============================
    // INITIALIZE
    // ==============================

    init() {
        this.container = document.getElementById('visualPlayer');

        if (!this.container) {
            console.warn('RadioVideos: #visualPlayer not found.');
            return;
        }

        this.buildPlayer();
        this.buildPlaylist();
        this.loadVideo();
    }

    // ==============================
    // BUILD VIDEO PLAYER
    // ==============================

    buildPlayer() {
        this.container.innerHTML = '';

        this.video = document.createElement('video');

        this.video.id = 'radioBackgroundVideo';

        this.video.autoplay = true;
        this.video.muted = true;
        this.video.defaultMuted = true;
        this.video.playsInline = true;
        this.video.controls = false;
        this.video.preload = 'metadata';

        this.video.setAttribute('playsinline', '');
        this.video.setAttribute('webkit-playsinline', '');

        Object.assign(this.video.style, {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            pointerEvents: 'none'
        });

        this.container.appendChild(this.video);

        this.video.addEventListener('ended', () => {
            this.next();
        });

        this.video.addEventListener('error', () => {
            console.warn(
                'RadioVideos: Could not load:',
                this.playlist[this.currentIndex]
            );

            this.next();
        });

        this.video.addEventListener('volumechange', () => {
            if (!this.video.muted || this.video.volume !== 0) {
                this.video.muted = true;
                this.video.volume = 0;
            }
        });
    }

    // ==============================
    // BUILD PLAYLIST
    // ==============================

    buildPlaylist() {
        this.playlist = [...this.videos];

        if (this.shuffle) {
            this.shufflePlaylist();
        }

        this.currentIndex = 0;
    }

    // ==============================
    // SHUFFLE
    // ==============================

    shufflePlaylist() {
        for (let i = this.playlist.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [
                this.playlist[i],
                this.playlist[j]
            ] = [
                this.playlist[j],
                this.playlist[i]
            ];
        }
    }

    // ==============================
    // LOAD VIDEO
    // ==============================

    loadVideo() {
        if (!this.video || !this.playlist.length) return;

        const filename = this.playlist[this.currentIndex];

        this.video.pause();
        this.video.src = this.baseURL + filename;
        this.video.muted = true;
        this.video.volume = 0;

        this.video.load();

        const playPromise = this.video.play();

        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.warn(
                    'RadioVideos: Playback could not start:',
                    error
                );
            });
        }

        window.dispatchEvent(
            new CustomEvent('radio:video-change', {
                detail: {
                    filename,
                    index: this.currentIndex,
                    total: this.playlist.length
                }
            })
        );
    }

    // ==============================
    // NEXT VIDEO
    // ==============================

    next() {
        if (!this.playlist.length) return;

        this.currentIndex++;

        if (this.currentIndex >= this.playlist.length) {
            this.currentIndex = 0;

            if (this.shuffle) {
                this.shufflePlaylist();
            }
        }

        this.loadVideo();
    }

    // ==============================
    // PREVIOUS VIDEO
    // ==============================

    previous() {
        if (!this.playlist.length) return;

        this.currentIndex--;

        if (this.currentIndex < 0) {
            this.currentIndex = this.playlist.length - 1;
        }

        this.loadVideo();
    }

    // ==============================
    // PLAY SPECIFIC VIDEO
    // ==============================

    play(filename) {
        const index = this.playlist.indexOf(filename);

        if (index === -1) {
            console.warn(
                'RadioVideos: Video not found:',
                filename
            );

            return;
        }

        this.currentIndex = index;
        this.loadVideo();
    }

    // ==============================
    // PAUSE
    // ==============================

    pause() {
        if (this.video) {
            this.video.pause();
        }
    }

    // ==============================
    // RESUME
    // ==============================

    resume() {
        if (this.video) {
            this.video.muted = true;

            this.video.play().catch(error => {
                console.warn(
                    'RadioVideos: Resume failed:',
                    error
                );
            });
        }
    }

    // ==============================
    // ENABLE / DISABLE SHUFFLE
    // ==============================

    setShuffle(enabled) {
        this.shuffle = Boolean(enabled);

        const current = this.playlist[this.currentIndex];

        this.buildPlaylist();

        const index = this.playlist.indexOf(current);

        if (index !== -1) {
            this.currentIndex = index;
        }
    }

    // ==============================
    // DESTROY
    // ==============================

    destroy() {
        if (this.video) {
            this.video.pause();
            this.video.removeAttribute('src');
            this.video.load();
            this.video.remove();
        }

        this.video = null;

        if (window.radioVideos === this) {
            delete window.radioVideos;
        }
    }
}

// ==============================
// INITIALIZE
// ==============================

const radioVideos = new RadioVideos();

window.radioVideos = radioVideos;

export default RadioVideos;
