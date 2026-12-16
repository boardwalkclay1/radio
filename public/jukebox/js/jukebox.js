/* ============================================
   BOARDWALK SKATE RADIO
   JUKEBOX MAIN CONTROLLER
============================================ */

class BoardwalkJukebox {
    constructor() {
        if (window.boardwalkJukebox) {
            return window.boardwalkJukebox;
        }

        this.api = '/api/jukebox';

        this.page = document.body.dataset.page || 'home';

        this.searchResults = [];

        this.init();

        window.boardwalkJukebox = this;
    }

    /* =====================================
       INITIALIZATION
    ===================================== */

    init() {
        switch (this.page) {
            case 'home':
            case 'search':
                this.initSearch();
                this.loadStats();
                break;

            case 'requests':
                this.initRequests();
                break;

            case 'library':
                this.initLibrary();
                break;

            case 'checkout':
                this.initCheckout();
                break;

            case 'admin':
                this.initAdmin();
                break;
        }
    }

    /* =====================================
       API CONNECTION
    ===================================== */

    async request(endpoint, options = {}) {
        const response = await fetch(
            `${this.api}${endpoint}`,
            {
                ...options,
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    ...(options.headers || {})
                },
                cache: 'no-store'
            }
        );

        const contentType =
            response.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
            throw new Error('Jukebox Worker did not return JSON.');
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || `Worker error: ${response.status}`
            );
        }

        return data;
    }

    /* =====================================
       STATION STATISTICS
    ===================================== */

    async loadStats() {
        const ids = [
            'totalSongs',
            'totalRequests',
            'pendingRequests',
            'totalPlayed'
        ];

        if (!ids.some(id => document.getElementById(id))) {
            return;
        }

        try {
            const data = await this.request('/stats');

            const stats = data.stats || {};

            const values = {
                totalSongs: stats.totalSongs,
                totalRequests: stats.totalRequests,
                pendingRequests: stats.pendingRequests,
                totalPlayed: stats.totalPlayed
            };

            Object.entries(values).forEach(([id, value]) => {
                const element = document.getElementById(id);

                if (!element) return;

                const number = Number(value);

                element.textContent =
                    Number.isFinite(number) && number >= 0
                        ? number.toLocaleString('en-US')
                        : '—';
            });

        } catch (error) {
            console.warn('Jukebox statistics:', error.message);
        }
    }

    /* =====================================
       SEARCH
    ===================================== */

    initSearch() {
        const form = document.getElementById('jukeboxSearchForm');

        if (!form) return;

        form.addEventListener('submit', event => {
            event.preventDefault();

            const input = document.getElementById('jukeboxSearch');

            const query = input.value.trim();

            if (query.length < 2) {
                this.setStatus('Enter at least two characters.');
                return;
            }

            this.searchSongs(query);
        });
    }

    async searchSongs(query) {
        const grid = document.getElementById('searchResults');

        if (!grid) return;

        grid.replaceChildren();

        this.setStatus('Searching music catalog...');

        try {
            const data = await this.request(
                `/search?q=${encodeURIComponent(query)}`
            );

            const songs = Array.isArray(data)
                ? data
                : data.results || data.songs || [];

            if (!Array.isArray(songs)) {
                throw new Error('Invalid search response.');
            }

            this.searchResults = songs.slice(0, 30);

            this.renderSongs(this.searchResults);

            this.setStatus(
                this.searchResults.length
                    ? `${this.searchResults.length} songs found.`
                    : 'No matching songs found.'
            );

        } catch (error) {
            console.error('Jukebox search:', error);

            this.setStatus(
                'Music search is unavailable. Please try again later.'
            );
        }
    }

    /* =====================================
       SONG CARDS
    ===================================== */

    renderSongs(songs) {
        const grid = document.getElementById('searchResults');

        if (!grid) return;

        grid.replaceChildren();

        songs.forEach(song => {
            const title = String(
                song.trackName || song.title || 'Unknown Song'
            );

            const artist = String(
                song.artistName || song.artist || 'Unknown Artist'
            );

            const album = String(
                song.collectionName || song.album || ''
            );

            const artwork =
                song.artworkUrl100 ||
                song.artwork ||
                '';

            const trackId =
                song.trackId ||
                song.id ||
                '';

            const card = document.createElement('article');
            card.className = 'jb-song-card';

            if (artwork) {
                const image = document.createElement('img');

                image.src = artwork;
                image.alt = `${title} album artwork`;
                image.loading = 'lazy';

                card.appendChild(image);
            }

            const heading = document.createElement('h3');
            heading.textContent = title;

            const artistElement = document.createElement('p');
            artistElement.textContent = artist;

            const albumElement = document.createElement('p');
            albumElement.textContent = album;

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'jb-btn jb-btn-primary';
            button.textContent = 'REQUEST SONG';

            button.addEventListener('click', () => {
                this.selectSong({
                    trackId,
                    title,
                    artist,
                    album,
                    artwork
                });
            });

            card.append(
                heading,
                artistElement,
                albumElement,
                button
            );

            grid.appendChild(card);
        });
    }

    /* =====================================
       SELECT SONG
    ===================================== */

    selectSong(song) {
        if (!song.trackId) {
            this.setStatus('This recording cannot be selected.');
            return;
        }

        const params = new URLSearchParams({
            trackId: String(song.trackId),
            title: song.title,
            artist: song.artist
        });

        window.location.href =
            `/jukebox/pages/checkout.html?${params.toString()}`;
    }

    /* =====================================
       REQUESTS PAGE
    ===================================== */

    async initRequests() {
        const container = document.getElementById('requestList');

        if (!container) return;

        container.textContent =
            'Request tracking requires a connected customer account.';
    }

    /* =====================================
       LIBRARY PAGE
    ===================================== */

    async initLibrary() {
        const container = document.getElementById('libraryGrid');

        if (!container) return;

        container.textContent = 'Loading music library...';

        try {
            const data = await this.request('/library');

            const songs = Array.isArray(data)
                ? data
                : data.songs || [];

            if (!Array.isArray(songs)) {
                throw new Error('Invalid library response.');
            }

            container.replaceChildren();

            if (!songs.length) {
                container.textContent = 'No songs available.';
                return;
            }

            songs.forEach(song => {
                const card = document.createElement('article');
                card.className = 'jb-song-card';

                const title = document.createElement('h3');
                title.textContent = String(song.title || 'Unknown Song');

                const artist = document.createElement('p');
                artist.textContent = String(song.artist || '');

                card.append(title, artist);
                container.appendChild(card);
            });

        } catch (error) {
            console.warn('Jukebox library:', error.message);

            container.textContent =
                'Music library is currently unavailable.';
        }
    }

    /* =====================================
       CHECKOUT PAGE
    ===================================== */

    initCheckout() {
        const container = document.getElementById('checkoutSong');

        if (!container) return;

        const params = new URLSearchParams(window.location.search);

        const trackId = params.get('trackId');
        const title = params.get('title');
        const artist = params.get('artist');

        if (!trackId || !title || !artist) {
            container.textContent = 'No song selected.';
            return;
        }

        const heading = document.createElement('h2');
        heading.textContent = title;

        const artistElement = document.createElement('p');
        artistElement.textContent = artist;

        container.replaceChildren(heading, artistElement);

        const status = document.getElementById('checkoutStatus');

        if (status) {
            status.textContent =
                'Payhip checkout is not connected yet. No payment has been initiated.';
        }
    }

    /* =====================================
       ADMIN PAGE
    ===================================== */

    initAdmin() {
        const container = document.getElementById('adminRequests');

        if (!container) return;

        container.textContent =
            'Administrator authentication is required.';
    }

    /* =====================================
       STATUS
    ===================================== */

    setStatus(message) {
        const element = document.getElementById('searchStatus');

        if (element) {
            element.textContent = message;
        }
    }
}

/* =====================================
   INITIALIZE
===================================== */

function initializeJukebox() {
    if (!window.boardwalkJukebox) {
        new BoardwalkJukebox();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeJukebox,
        { once: true }
    );
} else {
    initializeJukebox();
}
