/* =====================================
   BOARDWALK SKATE RADIO
   BID WARS MARKETPLACE

   Frontend marketplace controller.

   Worker endpoint:
   /api/bid-wars/positions

   Bidding and payments remain disabled
   until backend integration is completed.
===================================== */

class BidWars {
    constructor() {
        this.grid = document.getElementById('positionGrid');
        this.status = document.getElementById('marketStatus');

        if (!this.grid) return;

        this.api = '/api/bid-wars';

        this.positions = [];
        this.liveData = false;

        this.filter = document.getElementById('positionFilter');
        this.sort = document.getElementById('positionSort');

        this.dialog = document.getElementById('bidDialog');
        this.dialogTitle = document.getElementById('dialogTitle');
        this.dialogDetails = document.getElementById(
            'dialogPositionDetails'
        );

        this.bidAmount = document.getElementById('bidAmount');
        this.bidCalculation = document.getElementById(
            'bidCalculation'
        );

        this.currentPosition = null;

        this.init();
    }

    async init() {
        this.bindEvents();

        document.getElementById('currentYear').textContent =
            new Date().getFullYear();

        await this.loadPositions();
    }

    /* =====================================
       STARTING POSITION CONFIGURATION
    ===================================== */

    getStartingPrice(rank) {
        if (rank === 1) return 300;

        if (rank <= 5) {
            return 275 - (rank - 2) * 35;
        }

        if (rank <= 10) {
            return 125 - (rank - 6) * 12;
        }

        if (rank <= 15) {
            return 65 - (rank - 11) * 5;
        }

        if (rank <= 20) {
            return 35 - (rank - 16) * 3;
        }

        if (rank <= 25) {
            return 18 - (rank - 21) * 2;
        }

        return 9 - (rank - 26);
    }

    getDuration(rank) {
        if (rank === 1) return 30;
        if (rank <= 5) return 21;
        if (rank <= 10) return 14;
        if (rank <= 15) return 10;
        if (rank <= 20) return 7;
        if (rank <= 25) return 5;

        return 3;
    }

    /* =====================================
       FALLBACK POSITION DATA
    ===================================== */

    createPositions() {
        return Array.from({ length: 30 }, (_, index) => {
            const rank = index + 1;

            return {
                rank,
                starting_price: this.getStartingPrice(rank),
                duration_days: this.getDuration(rank),

                last_purchase_price: null,
                current_bid: null,

                advertiser: null,
                advertisement: null,

                status: 'available',

                auction_ends_at: null,
                advertising_ends_at: null
            };
        });
    }

    /* =====================================
       WORKER CONNECTION
    ===================================== */

    async loadPositions() {
        this.setStatus('Connecting to Bid Wars Worker...');

        try {
            const response = await fetch(
                `${this.api}/positions`,
                {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json'
                    },
                    cache: 'no-store'
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Worker returned HTTP ${response.status}`
                );
            }

            const data = await response.json();

            const positions = Array.isArray(data)
                ? data
                : data.positions;

            if (!Array.isArray(positions)) {
                throw new Error('Invalid positions response');
            }

            if (positions.length !== 30) {
                throw new Error('Expected 30 advertising positions');
            }

            this.positions = positions.map(position =>
                this.normalizePosition(position)
            );

            const ranks = this.positions.map(position => position.rank);

            if (new Set(ranks).size !== 30) {
                throw new Error('Duplicate position rankings');
            }

            this.positions.sort((a, b) => a.rank - b.rank);

            this.liveData = true;

            this.setStatus(
                'Advertising positions loaded. Bidding and payments are not yet enabled.'
            );

        } catch (error) {
            console.warn('Bid Wars Worker:', error.message);

            this.positions = this.createPositions();
            this.liveData = false;

            this.setStatus(
                'Marketplace preview: live Worker data is unavailable. No purchases or bids can be submitted.'
            );
        }

        this.render();
    }

    normalizePosition(position) {
        const rank = Number(position.rank);

        if (!Number.isInteger(rank) || rank < 1 || rank > 30) {
            throw new Error('Invalid position rank');
        }

        const startingPrice = Number(
            position.starting_price ?? position.price
        );

        const duration = Number(
            position.duration_days ?? position.days
        );

        if (
            !Number.isFinite(startingPrice) ||
            startingPrice <= 0 ||
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            throw new Error('Invalid position configuration');
        }

        const lastPrice = position.last_purchase_price == null
            ? null
            : Number(position.last_purchase_price);

        const currentBid = position.current_bid == null
            ? null
            : Number(position.current_bid);

        if (
            (lastPrice !== null &&
                (!Number.isFinite(lastPrice) || lastPrice < 0)) ||
            (currentBid !== null &&
                (!Number.isFinite(currentBid) || currentBid < 0))
        ) {
            throw new Error('Invalid position pricing');
        }

        return {
            rank,
            starting_price: startingPrice,
            duration_days: duration,

            last_purchase_price: lastPrice,
            current_bid: currentBid,

            advertiser: position.advertiser || null,
            advertisement: position.advertisement || null,

            status: position.status || 'available',

            auction_ends_at: position.auction_ends_at || null,
            advertising_ends_at:
                position.advertising_ends_at || null
        };
    }

    /* =====================================
       FORMATTING
    ===================================== */

    money(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(amount);
    }

    formatDate(value) {
        if (!value) return 'Not scheduled';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return 'Not scheduled';
        }

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    setStatus(message) {
        if (this.status) {
            this.status.textContent = message;
        }
    }

    /* =====================================
       POSITION FILTERING
    ===================================== */

    getFilteredPositions() {
        let positions = [...this.positions];

        switch (this.filter.value) {
            case 'premium':
                positions = positions.filter(p => p.rank <= 5);
                break;

            case 'high':
                positions = positions.filter(
                    p => p.rank >= 6 && p.rank <= 10
                );
                break;

            case 'standard':
                positions = positions.filter(
                    p => p.rank >= 11 && p.rank <= 20
                );
                break;

            case 'starter':
                positions = positions.filter(p => p.rank >= 21);
                break;
        }

        switch (this.sort.value) {
            case 'price-low':
                positions.sort(
                    (a, b) => a.starting_price - b.starting_price
                );
                break;

            case 'price-high':
                positions.sort(
                    (a, b) => b.starting_price - a.starting_price
                );
                break;

            case 'duration':
                positions.sort(
                    (a, b) => b.duration_days - a.duration_days
                );
                break;

            default:
                positions.sort((a, b) => a.rank - b.rank);
        }

        return positions;
    }

    /* =====================================
       POSITION CARDS
    ===================================== */

    createCard(position) {
        const card = document.createElement('article');

        card.className = 'position-card';

        if (position.rank <= 5) {
            card.classList.add('premium');
        }

        const badge = this.liveData
            ? position.advertiser
                ? 'ACTIVE AD'
                : 'AVAILABLE'
            : 'PREVIEW';

        const lastPrice = position.last_purchase_price == null
            ? 'Not yet sold'
            : this.money(position.last_purchase_price);

        const currentBid = position.current_bid == null
            ? 'No bids'
            : this.money(position.current_bid);

        card.innerHTML = `
            <div class="position-top">

                <span class="position-rank">
                    #${String(position.rank).padStart(2, '0')}
                </span>

                <span class="position-badge">
                    ${badge}
                </span>

            </div>

            <div class="ad-placeholder">

                <strong>YOUR AD HERE</strong>

                <span>
                    Boardwalk Skate Radio Advertising
                </span>

            </div>

            <div class="position-details">

                <div class="position-detail">
                    <span>Starting Price</span>
                    <strong>${this.money(position.starting_price)}</strong>
                </div>

                <div class="position-detail">
                    <span>Advertising Duration</span>
                    <strong>${position.duration_days} Days</strong>
                </div>

                <div class="position-detail">
                    <span>Last Purchase</span>
                    <strong>${lastPrice}</strong>
                </div>

                <div class="position-detail">
                    <span>Current Bid</span>
                    <strong>${currentBid}</strong>
                </div>

            </div>

            <button
                type="button"
                class="btn btn-primary position-open"
                data-position="${position.rank}">
                VIEW POSITION
            </button>
        `;

        return card;
    }

    render() {
        const positions = this.getFilteredPositions();

        this.grid.replaceChildren(
            ...positions.map(position => this.createCard(position))
        );
    }

    /* =====================================
       POSITION DETAILS
    ===================================== */

    openPosition(rank) {
        const position = this.positions.find(
            item => item.rank === rank
        );

        if (!position) return;

        this.currentPosition = position;

        this.dialogTitle.textContent =
            `Advertising Position #${position.rank}`;

        this.dialogDetails.innerHTML = `
            <div class="dialog-details">

                <div class="dialog-detail">
                    <span>Starting Price</span>
                    <strong>
                        ${this.money(position.starting_price)}
                    </strong>
                </div>

                <div class="dialog-detail">
                    <span>Advertising Duration</span>
                    <strong>
                        ${position.duration_days} Days
                    </strong>
                </div>

                <div class="dialog-detail">
                    <span>Last Purchase</span>
                    <strong>
                        ${
                            position.last_purchase_price == null
                                ? 'Not yet sold'
                                : this.money(position.last_purchase_price)
                        }
                    </strong>
                </div>

                <div class="dialog-detail">
                    <span>Current Bid</span>
                    <strong>
                        ${
                            position.current_bid == null
                                ? 'No bids'
                                : this.money(position.current_bid)
                        }
                    </strong>
                </div>

                <div class="dialog-detail">
                    <span>Auction Closes</span>
                    <strong>
                        ${this.formatDate(position.auction_ends_at)}
                    </strong>
                </div>

                <div class="dialog-detail">
                    <span>Current Term Ends</span>
                    <strong>
                        ${this.formatDate(position.advertising_ends_at)}
                    </strong>
                </div>

            </div>
        `;

        const minimum = Math.max(
            position.starting_price,
            position.current_bid == null
                ? 0
                : position.current_bid + 1
        );

        this.bidAmount.min = String(minimum);
        this.bidAmount.value = String(minimum);

        this.calculateBid();

        if (typeof this.dialog.showModal === 'function') {
            this.dialog.showModal();
        }
    }

    /* =====================================
       BID CALCULATOR
    ===================================== */

    calculateBid() {
        const raw = this.bidAmount.value.trim();
        const amount = Number(raw);

        const minimum = Number(this.bidAmount.min);

        if (
            !raw ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            amount > 100000000
        ) {
            this.bidCalculation.textContent =
                'Enter a valid positive bid amount.';
            return;
        }

        if (amount < minimum) {
            this.bidCalculation.textContent =
                `Minimum proposed bid: ${this.money(minimum)}`;
            return;
        }

        const platformShare = amount * 0.85;
        const holderReward = amount * 0.15;

        this.bidCalculation.innerHTML = `
            <strong>Proposed Distribution</strong>

            <p>
                Winning Bid:
                ${this.money(amount)}
            </p>

            <p>
                Platform Share:
                ${this.money(platformShare)}
            </p>

            <p>
                Outgoing Advertiser Reward:
                ${this.money(holderReward)}
            </p>

            <small>
                Illustration only. Actual eligibility,
                fees, and payment terms are not finalized.
            </small>
        `;
    }

    /* =====================================
       EVENTS
    ===================================== */

    bindEvents() {
        this.filter.addEventListener('change', () => {
            this.render();
        });

        this.sort.addEventListener('change', () => {
            this.render();
        });

        document.getElementById('refreshPositions')
            .addEventListener('click', () => {
                this.loadPositions();
            });

        this.grid.addEventListener('click', event => {
            const button = event.target.closest(
                '[data-position]'
            );

            if (!button) return;

            const rank = Number(button.dataset.position);

            this.openPosition(rank);
        });

        document.getElementById('closeBidDialog')
            .addEventListener('click', () => {
                this.dialog.close();
            });

        this.bidAmount.addEventListener('input', () => {
            this.calculateBid();
        });

        this.dialog.addEventListener('click', event => {
            if (event.target === this.dialog) {
                this.dialog.close();
            }
        });
    }
}

/* =====================================
   INITIALIZE
===================================== */

function initializeBidWars() {
    if (!window.bidWars) {
        window.bidWars = new BidWars();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeBidWars,
        { once: true }
    );
} else {
    initializeBidWars();
}
