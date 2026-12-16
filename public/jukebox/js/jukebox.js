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
        this.selectedSong = null;

        window.boardwalkJukebox = this;
        this.init();
    }

    /* =====================================
       INITIALIZATION
    ===================================== */

    init() {
        switch (this.page) {
            case 'home':
                this.initSearch();
                this.loadStats();
                break;

            case 'search':
                this.initSearch();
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

            case 'purchase-status':
                this.initPurchaseStatus();
                break;

            case 'request-details':
                this.initRequestDetails();
                break;

            case 'payment-history':
                this.initPaymentHistory();
                break;

            case 'admin':
                this.initAdmin();
                break;

            case 'purchase-queue':
                this.initPurchaseQueue();
                break;

            case 'add-song':
                this.initAddSong();
                break;

            case 'jukebox-settings':
                this.initSettings();
                break;

            case 'jukebox-rules':
                break;

            default:
                console.warn('Unknown Jukebox page:', this.page);
        }
    }

    /* =====================================
       API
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

    element(id) {
        return document.getElementById(id);
    }

    text(id, value) {
        const element = this.element(id);

        if (element) {
            element.textContent = String(value ?? '—');
        }
    }

    money(value) {
        const number = Number(value);

        if (!Number.isFinite(number)) return '—';

        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(number);
    }

    number(value) {
        const number = Number(value);

        return Number.isFinite(number) && number >= 0
            ? number.toLocaleString('en-US')
            : '—';
    }

    date(value) {
        if (!value) return '—';

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? '—'
            : date.toLocaleDateString('en-US');
    }

    setStatus(message, id = 'searchStatus') {
        this.text(id, message);
    }

    /* =====================================
       STATION STATISTICS
    ===================================== */

    async loadStats() {
        try {
            const data = await this.request('/stats');
            const stats = data.stats || {};

            this.text('totalSongs', this.number(stats.totalSongs));
            this.text('totalRequests', this.number(stats.totalRequests));
            this.text('pendingRequests', this.number(stats.pendingRequests));
            this.text('totalPlayed', this.number(stats.totalPlayed));

        } catch (error) {
            console.warn('Jukebox statistics:', error.message);
        }
    }

    /* =====================================
       SEARCH
    ===================================== */

    initSearch() {
        const form = this.element('jukeboxSearchForm');

        if (!form) return;

        form.addEventListener('submit', event => {
            event.preventDefault();

            const query = this.element('jukeboxSearch')?.value.trim();

            if (!query || query.length < 2) {
                this.setStatus('Enter at least two characters.');
                return;
            }

            this.searchSongs(query);
        });
    }

    async searchSongs(query) {
        const grid = this.element('searchResults');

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
                throw new Error('Invalid music search response.');
            }

            this.searchResults = songs.slice(0, 30);
            this.renderSongs(this.searchResults);

            this.setStatus(
                `${this.searchResults.length} songs found.`
            );

        } catch (error) {
            console.error('Jukebox search:', error);

            this.setStatus(
                'Music search is currently unavailable.'
            );
        }
    }

    renderSongs(songs) {
        const grid = this.element('searchResults');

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
                song.artworkUrl100 || song.artwork || '';

            const trackId = song.trackId || song.id || '';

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
       REQUESTS
    ===================================== */

    async initRequests() {
        const container = this.element('requestList');

        if (!container) return;

        container.textContent = 'Loading your requests...';

        try {
            const data = await this.request('/requests');
            const requests = data.requests || [];

            if (!Array.isArray(requests)) {
                throw new Error('Invalid request data.');
            }

            container.replaceChildren();

            this.text('requestTotal', this.number(requests.length));

            this.text(
                'requestPending',
                this.number(
                    requests.filter(item =>
                        ['pending', 'review'].includes(item.status)
                    ).length
                )
            );

            this.text(
                'requestCompleted',
                this.number(
                    requests.filter(item =>
                        item.status === 'completed'
                    ).length
                )
            );

            if (!requests.length) {
                container.textContent = 'No song requests yet.';
                return;
            }

            requests.forEach(request => {
                const card = document.createElement('article');
                card.className = 'request-item';

                const info = document.createElement('div');

                const heading = document.createElement('h3');
                heading.textContent = request.title || 'Song Request';

                const artist = document.createElement('p');
                artist.textContent = request.artist || '';

                const status = document.createElement('span');
                status.className = 'request-status';
                status.textContent = request.status || 'Pending';

                const link = document.createElement('a');
                link.className = 'jb-btn jb-btn-secondary';
                link.textContent = 'VIEW DETAILS';

                link.href =
                    `/jukebox/pages/request-details.html?id=${encodeURIComponent(request.id)}`;

                info.append(heading, artist, status);
                card.append(info, link);
                container.appendChild(card);
            });

        } catch (error) {
            container.textContent =
                'Sign in to view your verified song requests.';
        }
    }

    /* =====================================
       LIBRARY
    ===================================== */

    async initLibrary() {
        const container = this.element('libraryGrid');

        if (!container) return;

        container.textContent = 'Loading music library...';

        try {
            const data = await this.request('/library');
            const songs = data.songs || [];

            if (!Array.isArray(songs)) {
                throw new Error('Invalid library response.');
            }

            container.replaceChildren();

            if (!songs.length) {
                container.textContent = 'No songs available.';
                this.text('libraryStatus', 'No recordings found.');
                return;
            }

            songs.forEach(song => {
                const card = document.createElement('article');
                card.className = 'jb-song-card';

                if (song.artwork_url) {
                    const image = document.createElement('img');
                    image.src = song.artwork_url;
                    image.alt = `${song.title} artwork`;
                    image.loading = 'lazy';
                    card.appendChild(image);
                }

                const title = document.createElement('h3');
                title.textContent = song.title || 'Unknown Song';

                const artist = document.createElement('p');
                artist.textContent = song.artist || '';

                const album = document.createElement('p');
                album.textContent = song.album || '';

                card.append(title, artist, album);
                container.appendChild(card);
            });

            this.text(
                'libraryStatus',
                `${songs.length} recordings displayed.`
            );

        } catch (error) {
            container.textContent =
                'Music library is currently unavailable.';
            this.text('libraryStatus', 'Unable to load library.');
        }
    }

    /* =====================================
       CHECKOUT
    ===================================== */

    initCheckout() {
        const container = this.element('checkoutSong');

        if (!container) return;

        const params = new URLSearchParams(window.location.search);

        const trackId = params.get('trackId');
        const title = params.get('title');
        const artist = params.get('artist');

        if (!trackId || !title || !artist) {
            container.textContent = 'No song selected.';
            return;
        }

        this.selectedSong = { trackId, title, artist };

        const heading = document.createElement('h2');
        heading.textContent = title;

        const artistElement = document.createElement('p');
        artistElement.textContent = artist;

        container.replaceChildren(heading, artistElement);

        const form = this.element('jukeboxCheckoutForm');

        form?.addEventListener('submit', event => {
            event.preventDefault();

            this.text(
                'checkoutStatus',
                'Payhip checkout is not configured yet. No payment was submitted.'
            );
        });

        this.text(
            'checkoutStatus',
            'Payhip checkout is not connected yet.'
        );
    }

    /* =====================================
       PURCHASE STATUS
    ===================================== */

    async initPurchaseStatus() {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');

        if (!id || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
            this.text(
                'purchaseStatusMessage',
                'No valid request reference was provided.'
            );
            return;
        }

        try {
            const data = await this.request(
                `/requests/${encodeURIComponent(id)}`
            );

            const request = data.request;

            if (!request) throw new Error('Request unavailable');

            this.text('purchaseRequestId', request.id);
            this.text('purchaseSongTitle', request.title);
            this.text('purchaseSongArtist', request.artist);
            this.text('purchasePaymentStatus', request.payment_status);
            this.text('purchaseFulfillmentStatus', request.status);
            this.text('purchaseStatusBadge', request.status);
            this.text('purchaseStatusTitle', 'Request Status');
            this.text(
                'purchaseStatusMessage',
                'Request details retrieved from your account.'
            );

        } catch {
            this.text(
                'purchaseStatusMessage',
                'Sign in to view your verified request status.'
            );
        }
    }

    /* =====================================
       REQUEST DETAILS
    ===================================== */

    async initRequestDetails() {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');

        if (!id || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
            this.text('requestDetailsStatus', 'Invalid request reference.');
            return;
        }

        try {
            const data = await this.request(
                `/requests/${encodeURIComponent(id)}`
            );

            const request = data.request;

            if (!request) throw new Error('Request unavailable');

            this.text('detailsRequestId', request.id);
            this.text('detailsSongTitle', request.title);
            this.text('detailsArtist', request.artist);
            this.text('detailsAlbum', request.album);
            this.text('detailsStatusBadge', request.status);
            this.text('detailsRequestType', request.request_type);
            this.text('detailsSubmitted', this.date(request.created_at));
            this.text('detailsPayment', request.payment_status);
            this.text('detailsAcquisition', request.acquisition_status);
            this.text('detailsScheduling', request.scheduling_status);

            this.text('requestDetailsStatus', 'Request loaded.');

        } catch {
            this.text(
                'requestDetailsStatus',
                'Sign in to view your request details.'
            );
        }
    }

    /* =====================================
       PAYMENT HISTORY
    ===================================== */

    async initPaymentHistory() {
        const rows = this.element('paymentHistoryRows');

        if (!rows) return;

        try {
            const data = await this.request('/payments');
            const payments = data.payments || [];

            if (!Array.isArray(payments)) {
                throw new Error('Invalid payment history.');
            }

            rows.replaceChildren();

            this.text('paymentTotal', this.number(payments.length));

            const paid = payments
                .filter(item => item.status === 'paid')
                .reduce((sum, item) => sum + Number(item.amount || 0), 0);

            const refunded = payments
                .filter(item => item.status === 'refunded')
                .reduce((sum, item) => sum + Number(item.amount || 0), 0);

            this.text('paymentSpent', this.money(paid));
            this.text('paymentRefunded', this.money(refunded));

            if (!payments.length) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 6;
                cell.textContent = 'No transactions found.';
                row.appendChild(cell);
                rows.appendChild(row);
                return;
            }

            payments.forEach(payment => {
                const row = document.createElement('tr');

                const values = [
                    this.date(payment.created_at),
                    payment.song_title || 'Song Request',
                    this.money(payment.amount),
                    payment.provider || 'Payhip',
                    payment.status || 'Unknown',
                    payment.receipt_reference || '—'
                ];

                values.forEach(value => {
                    const cell = document.createElement('td');
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                rows.appendChild(row);
            });

            this.text('paymentHistoryStatus', 'Payment history loaded.');

        } catch {
            this.text(
                'paymentHistoryStatus',
                'Sign in to view your verified payment history.'
            );
        }
    }

    /* =====================================
       ADMINISTRATOR ACCESS
    ===================================== */

    initAdmin() {
        this.text(
            'adminRequests',
            'Administrator authentication is required.'
        );
    }

    initPurchaseQueue() {
        this.text(
            'purchaseQueueStatus',
            'Administrator authentication is required.'
        );
    }

    /* =====================================
       ADD SONG PREVIEW
    ===================================== */

    initAddSong() {
        const form = this.element('addSongForm');
        const previewButton = this.element('previewSong');

        if (!form || !previewButton) return;

        previewButton.addEventListener('click', () => {
            this.text(
                'addSongTitlePreview',
                this.element('songTitle')?.value.trim() || 'SONG TITLE'
            );

            this.text(
                'addSongArtistPreview',
                this.element('songArtist')?.value.trim() || 'Artist Name'
            );

            this.text(
                'addSongAlbumPreview',
                this.element('songAlbum')?.value.trim() || 'Album'
            );

            const status = this.element('songStatus')?.value || 'pending';

            this.text(
                'addSongStatusPreview',
                status.toUpperCase()
            );

            const artwork = this.element('songArtwork')?.value.trim();
            const container = this.element('addSongArtworkPreview');

            if (container) {
                container.replaceChildren();

                if (artwork) {
                    try {
                        const url = new URL(artwork);

                        if (url.protocol !== 'https:') {
                            throw new Error('Invalid artwork URL');
                        }

                        const image = document.createElement('img');
                        image.src = url.href;
                        image.alt = 'Song artwork preview';
                        container.appendChild(image);

                    } catch {
                        container.textContent = 'INVALID ARTWORK URL';
                    }
                } else {
                    container.textContent = '♫';
                }
            }

            this.text('addSongStatus', 'Preview updated. Nothing saved.');
        });

        form.addEventListener('submit', event => {
            event.preventDefault();

            this.text(
                'addSongStatus',
                'Saving requires authenticated administrator access.'
            );
        });
    }

    /* =====================================
       SETTINGS
    ===================================== */

    initSettings() {
        const form = this.element('jukeboxSettingsForm');

        form?.addEventListener('submit', event => {
            event.preventDefault();

            this.text(
                'settingsStatus',
                'Administrator authentication is required to save settings.'
            );
        });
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
