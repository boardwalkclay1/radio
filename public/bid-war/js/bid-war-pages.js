/* =====================================
   BOARDWALK BID WARS
   SHARED PAGE CONTROLLER
===================================== */

class BidWarPages {
    constructor() {
        this.page = document.body.dataset.page;

        // Same-origin Worker route.
        // Must be implemented and authenticated server-side.
        this.api = '/api/bid-wars';

        this.imageURL = null;

        this.init();
    }

    init() {
        switch (this.page) {
            case 'create-ad':
                this.initCreateAd();
                break;

            case 'dashboard':
                this.initDashboard();
                break;

            case 'auctions':
                this.initAuctions();
                break;
        }
    }

    /* =====================================
       API
    ===================================== */

    async request(path) {
        const response = await fetch(`${this.api}${path}`, {
            method: 'GET',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json'
            },
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(`Worker returned HTTP ${response.status}`);
        }

        const contentType = response.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
            throw new Error('Worker did not return JSON');
        }

        return response.json();
    }

    /* =====================================
       CREATE ADVERTISEMENT
    ===================================== */

    initCreateAd() {
        const form = document.getElementById('createAdForm');
        const select = document.getElementById('advertisementPosition');

        if (!form || !select) return;

        for (let rank = 1; rank <= 30; rank++) {
            const option = document.createElement('option');

            option.value = String(rank);
            option.textContent = `Position #${rank}`;

            select.appendChild(option);
        }

        document.getElementById('previewAd')
            .addEventListener('click', () => {
                this.previewAdvertisement();
            });

        form.addEventListener('submit', event => {
            event.preventDefault();

            if (!form.reportValidity()) return;

            const status = document.getElementById('adFormStatus');

            status.textContent =
                'Advertisement saving is not available yet. ' +
                'Your information has not been submitted or purchased.';
        });

        window.addEventListener('beforeunload', () => {
            if (this.imageURL) {
                URL.revokeObjectURL(this.imageURL);
            }
        });
    }

    previewAdvertisement() {
        const form = document.getElementById('createAdForm');

        if (!form) return;

        const name = form.elements.businessName.value.trim();
        const description = form.elements.description.value.trim();
        const website = form.elements.businessWebsite.value.trim();
        const image = document.getElementById('advertisementImage').files[0];
        const status = document.getElementById('adFormStatus');

        if (!name || !description || !website) {
            status.textContent =
                'Enter your business name, website, and description first.';
            return;
        }

        try {
            const url = new URL(website);

            if (!['https:', 'http:'].includes(url.protocol)) {
                throw new Error('Invalid website');
            }
        } catch {
            status.textContent = 'Enter a valid business website.';
            return;
        }

        document.getElementById('previewBusinessName').textContent = name;
        document.getElementById('previewDescription').textContent = description;

        const imageContainer = document.getElementById('previewImage');

        if (image) {
            const allowed = [
                'image/jpeg',
                'image/png',
                'image/webp'
            ];

            if (!allowed.includes(image.type)) {
                status.textContent = 'Use a JPG, PNG, or WebP image.';
                return;
            }

            if (image.size > 5 * 1024 * 1024) {
                status.textContent = 'Image must be 5 MB or smaller.';
                return;
            }

            if (this.imageURL) {
                URL.revokeObjectURL(this.imageURL);
            }

            this.imageURL = URL.createObjectURL(image);

            const preview = document.createElement('img');
            preview.src = this.imageURL;
            preview.alt = 'Advertisement preview';

            imageContainer.replaceChildren(preview);
        } else {
            imageContainer.textContent = 'NO IMAGE SELECTED';
        }

        status.textContent = 'Advertisement preview updated.';
    }

    /* =====================================
       ADVERTISER DASHBOARD
    ===================================== */

    async initDashboard() {
        const status = document.getElementById('dashboardStatus');

        if (!status) return;

        status.textContent = 'Checking advertiser account...';

        try {
            const data = await this.request('/advertiser/dashboard');

            if (!data || typeof data !== 'object') {
                throw new Error('Invalid dashboard response');
            }

            this.renderDashboard(data);

            status.textContent = 'Dashboard loaded.';

        } catch (error) {
            console.warn('Bid Wars dashboard:', error.message);

            status.textContent =
                'Dashboard unavailable. An authenticated advertiser ' +
                'account and Worker endpoint are required.';
        }
    }

    renderDashboard(data) {
        const stats = data.stats || {};

        const setNumber = (id, value) => {
            const element = document.getElementById(id);

            if (!element) return;

            const number = Number(value);

            element.textContent =
                Number.isFinite(number) && number >= 0
                    ? number.toLocaleString('en-US')
                    : '—';
        };

        setNumber('activeAds', stats.activeAds);
        setNumber('activeBids', stats.activeBids);
        setNumber('totalImpressions', stats.totalImpressions);

        const rewards = document.getElementById('totalRewards');

        if (rewards) {
            const amount = Number(stats.totalRewards);

            rewards.textContent =
                Number.isFinite(amount) && amount >= 0
                    ? new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD'
                    }).format(amount)
                    : '—';
        }

        const sections = [
            ['myAdvertisements', data.advertisements],
            ['myBids', data.bids],
            ['myRewards', data.rewards],
            ['myPayments', data.payments]
        ];

        sections.forEach(([id, records]) => {
            const container = document.getElementById(id);

            if (!container) return;

            container.replaceChildren();

            if (!Array.isArray(records) || records.length === 0) {
                const message = document.createElement('p');
                message.textContent = 'No records available.';
                container.appendChild(message);
                return;
            }

            records.slice(0, 50).forEach(record => {
                const item = document.createElement('div');
                item.className = 'bw-auction-card';

                const heading = document.createElement('h3');
                heading.textContent =
                    String(record.title || record.name || 'Record');

                const description = document.createElement('p');
                description.textContent =
                    String(record.status || record.description || '');

                item.append(heading, description);
                container.appendChild(item);
            });
        });
    }

    /* =====================================
       AUCTIONS
    ===================================== */

    initAuctions() {
        const button = document.getElementById('refreshAuctions');

        button?.addEventListener('click', () => {
            this.loadAuctions();
        });

        this.loadAuctions();
    }

    async loadAuctions() {
        const grid = document.getElementById('auctionGrid');
        const status = document.getElementById('auctionStatus');

        if (!grid || !status) return;

        grid.replaceChildren();
        status.textContent = 'Loading auctions...';

        try {
            const data = await this.request('/auctions');

            const auctions = Array.isArray(data)
                ? data
                : data.auctions;

            if (!Array.isArray(auctions)) {
                throw new Error('Invalid auctions response');
            }

            if (!auctions.length) {
                status.textContent = 'No auctions are currently scheduled.';
                return;
            }

            auctions.slice(0, 30).forEach(auction => {
                const card = document.createElement('article');
                card.className = 'bw-auction-card';

                const title = document.createElement('h3');
                title.textContent =
                    `POSITION #${Number(auction.position_rank) || '—'}`;

                const bid = document.createElement('p');

                const amount = Number(auction.current_bid);

                bid.textContent =
                    Number.isFinite(amount) && amount >= 0
                        ? `Current bid: $${amount.toLocaleString('en-US')}`
                        : 'No bids';

                const deadline = document.createElement('p');

                const date = new Date(auction.ends_at);

                deadline.textContent =
                    Number.isNaN(date.getTime())
                        ? 'Closing date not scheduled'
                        : `Closes: ${date.toLocaleString('en-US')}`;

                const link = document.createElement('a');
                link.href = '/bid-war/#marketplace';
                link.className = 'bw-btn';
                link.textContent = 'VIEW MARKETPLACE';

                card.append(title, bid, deadline, link);
                grid.appendChild(card);
            });

            status.textContent =
                `${Math.min(auctions.length, 30)} auctions displayed.`;

        } catch (error) {
            console.warn('Bid Wars auctions:', error.message);

            status.textContent =
                'Live auctions are unavailable until the Worker endpoint is connected.';
        }
    }
}

/* =====================================
   INITIALIZE
===================================== */

function initializeBidWarPages() {
    if (!window.bidWarPages) {
        window.bidWarPages = new BidWarPages();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeBidWarPages,
        { once: true }
    );
} else {
    initializeBidWarPages();
}
