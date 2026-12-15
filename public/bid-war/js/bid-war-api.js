/* =====================================
   BOARDWALK BID WARS
   WORKER API CONNECTION
===================================== */

class BidWarAPI {
    constructor() {
        this.base = '/api/bid-wars';
    }

    async request(endpoint, options = {}) {
        const response = await fetch(
            `${this.base}${endpoint}`,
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
            throw new Error(
                'Bid Wars Worker did not return JSON.'
            );
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error ||
                `Worker error: ${response.status}`
            );
        }

        return data;
    }

    // MARKETPLACE POSITIONS

    async getPositions() {
        return this.request('/positions');
    }

    // ACTIVE AND UPCOMING AUCTIONS

    async getAuctions() {
        return this.request('/auctions');
    }

    // ADVERTISER DASHBOARD

    async getDashboard() {
        return this.request('/advertiser/dashboard');
    }

    // INDIVIDUAL POSITION

    async getPosition(rank) {
        const position = Number(rank);

        if (
            !Number.isInteger(position) ||
            position < 1 ||
            position > 30
        ) {
            throw new Error('Invalid advertising position.');
        }

        return this.request(`/positions/${position}`);
    }

    // CONNECTION TEST

    async health() {
        return this.request('/health');
    }
}

window.bidWarAPI = new BidWarAPI();
