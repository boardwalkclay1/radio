/* ============================================
   BOARDWALK SKATE RADIO
   BID WARS API MODULE
============================================ */

const API = "/api/bid-wars";

const CONFIG = {
    totalPositions: 30,
    platformPercentage: 85,
    holderPercentage: 15,

    biddingEnabled: false,
    paymentsEnabled: false,
    rewardsEnabled: false
};

/* ============================================
   RESPONSE HELPERS
============================================ */

function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

function fail(message, status = 400) {
    return json({
        success: false,
        error: message
    }, status);
}

/* ============================================
   STARTING PRICES
============================================ */

function getStartingPrice(rank) {
    if (rank === 1) return 300;

    if (rank <= 5) {
        return 275 - ((rank - 2) * 35);
    }

    if (rank <= 10) {
        return 125 - ((rank - 6) * 12);
    }

    if (rank <= 15) {
        return 65 - ((rank - 11) * 5);
    }

    if (rank <= 20) {
        return 35 - ((rank - 16) * 3);
    }

    if (rank <= 25) {
        return 18 - ((rank - 21) * 2);
    }

    return 9 - (rank - 26);
}

/* ============================================
   ADVERTISING DURATIONS
============================================ */

function getDuration(rank) {
    if (rank === 1) return 30;
    if (rank <= 5) return 21;
    if (rank <= 10) return 14;
    if (rank <= 15) return 10;
    if (rank <= 20) return 7;
    if (rank <= 25) return 5;

    return 3;
}

/* ============================================
   DEFAULT POSITION DATA
============================================ */

function createDefaultPositions() {
    return Array.from(
        { length: CONFIG.totalPositions },
        (_, index) => {
            const rank = index + 1;

            return {
                rank,
                starting_price: getStartingPrice(rank),
                duration_days: getDuration(rank),

                last_purchase_price: null,
                current_bid: null,

                advertiser: null,
                advertisement: null,

                status: "available",

                auction_ends_at: null,
                advertising_ends_at: null
            };
        }
    );
}

/* ============================================
   VALIDATION
============================================ */

function validRank(rank) {
    return (
        Number.isInteger(rank) &&
        rank >= 1 &&
        rank <= 30
    );
}

function validMoney(value) {
    return (
        Number.isFinite(value) &&
        value >= 0
    );
}

function normalizePosition(row) {
    const rank = Number(row.rank);

    if (!validRank(rank)) {
        throw new Error("Invalid position rank");
    }

    const startingPrice = Number(row.starting_price);
    const duration = Number(row.duration_days);

    if (
        !Number.isFinite(startingPrice) ||
        startingPrice <= 0 ||
        !Number.isInteger(duration) ||
        duration <= 0
    ) {
        throw new Error("Invalid position configuration");
    }

    const lastPrice = row.last_purchase_price == null
        ? null
        : Number(row.last_purchase_price);

    const currentBid = row.current_bid == null
        ? null
        : Number(row.current_bid);

    if (
        (lastPrice !== null && !validMoney(lastPrice)) ||
        (currentBid !== null && !validMoney(currentBid))
    ) {
        throw new Error("Invalid position pricing");
    }

    return {
        rank,

        starting_price: startingPrice,
        duration_days: duration,

        last_purchase_price: lastPrice,
        current_bid: currentBid,

        advertiser: row.advertiser || null,
        advertisement: null,

        status: row.status || "available",

        auction_ends_at: row.auction_ends_at || null,
        advertising_ends_at:
            row.advertising_ends_at || null
    };
}

/* ============================================
   DATABASE CONNECTION
============================================ */

function getDB(env) {
    return env.DB || null;
}

/* ============================================
   HEALTH
============================================ */

function health(env) {
    return json({
        success: true,

        service: "Boardwalk Bid Wars",
        status: "online",

        total_positions: CONFIG.totalPositions,

        database_connected: Boolean(getDB(env)),

        bidding_enabled: CONFIG.biddingEnabled,
        payments_enabled: CONFIG.paymentsEnabled,
        rewards_enabled: CONFIG.rewardsEnabled,

        platform_percentage: CONFIG.platformPercentage,
        holder_percentage: CONFIG.holderPercentage
    });
}

/* ============================================
   ALL 30 POSITIONS
============================================ */

async function getPositions(env) {
    const db = getDB(env);

    if (!db) {
        return json({
            success: true,
            mode: "preview",
            positions: createDefaultPositions()
        });
    }

    try {
        const result = await db.prepare(`
            SELECT
                rank,
                starting_price,
                duration_days,
                last_purchase_price,
                current_bid,
                advertiser,
                status,
                auction_ends_at,
                advertising_ends_at
            FROM ad_positions
            ORDER BY rank ASC
        `).all();

        const rows = result.results || [];

        if (rows.length !== 30) {
            return fail(
                "Database must contain exactly 30 positions",
                503
            );
        }

        const positions = rows.map(normalizePosition);

        const ranks = new Set(
            positions.map(position => position.rank)
        );

        if (ranks.size !== 30) {
            return fail(
                "Duplicate advertising positions",
                503
            );
        }

        return json({
            success: true,
            mode: "database",
            positions
        });

    } catch (error) {
        console.error("Bid Wars positions:", error);

        return fail(
            "Unable to load advertising positions",
            503
        );
    }
}

/* ============================================
   INDIVIDUAL POSITION
============================================ */

async function getPosition(env, rank) {
    if (!validRank(rank)) {
        return fail(
            "Invalid advertising position",
            400
        );
    }

    const db = getDB(env);

    if (!db) {
        return json({
            success: true,
            mode: "preview",
            position: createDefaultPositions()[rank - 1]
        });
    }

    try {
        const row = await db.prepare(`
            SELECT
                rank,
                starting_price,
                duration_days,
                last_purchase_price,
                current_bid,
                advertiser,
                status,
                auction_ends_at,
                advertising_ends_at
            FROM ad_positions
            WHERE rank = ?
        `).bind(rank).first();

        if (!row) {
            return fail("Position not found", 404);
        }

        return json({
            success: true,
            mode: "database",
            position: normalizePosition(row)
        });

    } catch (error) {
        console.error("Bid Wars position:", error);

        return fail(
            "Unable to load position",
            503
        );
    }
}

/* ============================================
   ACTIVE AUCTIONS
============================================ */

async function getAuctions(env) {
    const db = getDB(env);

    if (!db) {
        return json({
            success: true,
            mode: "preview",
            auctions: []
        });
    }

    try {
        const result = await db.prepare(`
            SELECT
                id,
                position_rank,
                current_bid,
                ends_at,
                status
            FROM ad_auctions
            WHERE status = 'open'
            ORDER BY ends_at ASC
            LIMIT 30
        `).all();

        return json({
            success: true,
            mode: "database",
            auctions: result.results || []
        });

    } catch (error) {
        console.error("Bid Wars auctions:", error);

        return fail(
            "Unable to load auctions",
            503
        );
    }
}

/* ============================================
   REWARD CALCULATOR
============================================ */

function calculateDistribution(amount, eligible = true) {
    const value = Number(amount);

    if (
        !Number.isFinite(value) ||
        value <= 0 ||
        value > 100000000
    ) {
        throw new Error("Invalid purchase amount");
    }

    const cents = Math.round(value * 100);

    const rewardCents = eligible
        ? Math.round(cents * 0.15)
        : 0;

    const platformCents = cents - rewardCents;

    return {
        purchase_amount: cents / 100,

        platform_share: platformCents / 100,
        holder_reward: rewardCents / 100,

        eligible,
        currency: "USD"
    };
}

function rewardEstimate(url) {
    const rawAmount = url.searchParams.get("amount");

    if (!rawAmount || rawAmount.trim() === "") {
        return fail("Purchase amount required", 400);
    }

    const amount = Number(rawAmount);

    const eligible =
        url.searchParams.get("eligible") === "true";

    try {
        return json({
            success: true,
            mode: "estimate",

            distribution: calculateDistribution(
                amount,
                eligible
            ),

            disclaimer:
                "Illustration only. No payout is guaranteed."
        });

    } catch {
        return fail("Invalid purchase amount", 400);
    }
}

/* ============================================
   ADVERTISER DASHBOARD
============================================ */

function advertiserDashboard() {
    return fail(
        "Advertiser authentication required",
        401
    );
}

/* ============================================
   MAIN BID WARS ROUTER
============================================ */

const bidWars = {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);

        const path =
            url.pathname.replace(/\/+$/, "") || "/";

        // =====================================
        // METHOD VALIDATION
        // =====================================

        if (request.method !== "GET") {
            return fail(
                "Bidding, purchases, and account changes are not enabled",
                501
            );
        }

        // =====================================
        // HEALTH
        // =====================================

        if (path === `${API}/health`) {
            return health(env);
        }

        // =====================================
        // ALL POSITIONS
        // =====================================

        if (path === `${API}/positions`) {
            return getPositions(env);
        }

        // =====================================
        // INDIVIDUAL POSITION
        // =====================================

        const positionMatch = path.match(
            /^\/api\/bid-wars\/positions\/(\d+)$/
        );

        if (positionMatch) {
            return getPosition(
                env,
                Number(positionMatch[1])
            );
        }

        // =====================================
        // AUCTIONS
        // =====================================

        if (path === `${API}/auctions`) {
            return getAuctions(env);
        }

        // =====================================
        // REWARD ESTIMATE
        // =====================================

        if (path === `${API}/rewards/estimate`) {
            return rewardEstimate(url);
        }

        // =====================================
        // ADVERTISER DASHBOARD
        // =====================================

        if (
            path === `${API}/advertiser/dashboard`
        ) {
            return advertiserDashboard();
        }

        // =====================================
        // UNKNOWN ROUTE
        // =====================================

        return fail(
            "Bid Wars endpoint not found",
            404
        );
    }
};

export default bidWars;
