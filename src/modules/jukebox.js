/* ============================================
   BOARDWALK SKATE RADIO
   JUKEBOX WORKER MODULE
   D1: db_boardwalk
============================================ */

const API = "/api/jukebox";

const jsonHeaders = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
};

function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: jsonHeaders
    });
}

function fail(message, status = 400) {
    return json({
        success: false,
        error: message
    }, status);
}

function getDB(env) {
    return env.db_boardwalk || null;
}

function requireDB(env) {
    const db = getDB(env);

    if (!db) {
        throw new Error("D1 binding db_boardwalk unavailable");
    }

    return db;
}

function validId(value) {
    return typeof value === "string" &&
        /^[a-zA-Z0-9_-]{1,100}$/.test(value);
}

function safeString(value, max = 200) {
    return typeof value === "string"
        ? value.trim().slice(0, max)
        : "";
}

/* ============================================
   HEALTH
============================================ */

function health(env) {
    return json({
        success: true,
        service: "Boardwalk Jukebox",
        status: "online",
        database_configured: Boolean(getDB(env)),
        music_search_enabled: true,
        checkout_enabled: false,
        automatic_purchase_enabled: false,
        admin_access_enabled: false
    });
}

/* ============================================
   ITUNES MUSIC SEARCH
============================================ */

async function searchSongs(url) {
    const query = safeString(
        url.searchParams.get("q"),
        100
    );

    if (query.length < 2) {
        return fail("Enter at least two characters", 400);
    }

    const searchURL = new URL(
        "https://itunes.apple.com/search"
    );

    searchURL.searchParams.set("term", query);
    searchURL.searchParams.set("country", "US");
    searchURL.searchParams.set("media", "music");
    searchURL.searchParams.set("entity", "song");
    searchURL.searchParams.set("limit", "30");

    try {
        const response = await fetch(searchURL.toString(), {
            headers: {
                Accept: "application/json"
            },
            cf: {
                cacheTtl: 300,
                cacheEverything: true
            }
        });

        if (!response.ok) {
            return fail("Music catalog unavailable", 502);
        }

        const data = await response.json();

        const songs = (data.results || [])
            .filter(song =>
                song.wrapperType === "track" &&
                song.kind === "song"
            )
            .map(song => ({
                trackId: song.trackId,
                trackName: song.trackName,
                artistName: song.artistName,
                collectionName: song.collectionName,
                artworkUrl100: song.artworkUrl100,
                trackViewUrl: song.trackViewUrl,
                trackPrice: song.trackPrice ?? null,
                currency: song.currency || "USD",
                primaryGenreName: song.primaryGenreName,
                releaseDate: song.releaseDate
            }));

        return json({
            success: true,
            results: songs,
            count: songs.length
        });

    } catch (error) {
        console.error("Jukebox search:", error);

        return fail("Music search failed", 502);
    }
}

/* ============================================
   PUBLIC STATION STATISTICS
============================================ */

async function getStats(env) {
    try {
        const db = requireDB(env);

        const result = await db.batch([
            db.prepare(`
                SELECT COUNT(*) AS total
                FROM jukebox_songs
                WHERE status = 'approved'
            `),

            db.prepare(`
                SELECT COUNT(*) AS total
                FROM jukebox_requests
            `),

            db.prepare(`
                SELECT COUNT(*) AS total
                FROM jukebox_requests
                WHERE status IN ('pending', 'review')
            `),

            db.prepare(`
                SELECT COUNT(*) AS total
                FROM jukebox_requests
                WHERE status = 'completed'
            `)
        ]);

        return json({
            success: true,
            stats: {
                totalSongs: result[0].results[0]?.total ?? 0,
                totalRequests: result[1].results[0]?.total ?? 0,
                pendingRequests: result[2].results[0]?.total ?? 0,
                totalPlayed: result[3].results[0]?.total ?? 0
            }
        });

    } catch (error) {
        console.error("Jukebox statistics:", error);
        return fail("Statistics unavailable", 503);
    }
}

/* ============================================
   PUBLIC MUSIC LIBRARY
============================================ */

async function getLibrary(env, url) {
    try {
        const db = requireDB(env);

        const query = safeString(
            url.searchParams.get("q"),
            100
        );

        let statement;

        if (query) {
            statement = db.prepare(`
                SELECT
                    id,
                    track_id,
                    title,
                    artist,
                    album,
                    genre,
                    artwork_url,
                    status
                FROM jukebox_songs
                WHERE status = 'approved'
                AND (
                    title LIKE ?
                    OR artist LIKE ?
                    OR album LIKE ?
                )
                ORDER BY artist, title
                LIMIT 100
            `).bind(
                `%${query}%`,
                `%${query}%`,
                `%${query}%`
            );
        } else {
            statement = db.prepare(`
                SELECT
                    id,
                    track_id,
                    title,
                    artist,
                    album,
                    genre,
                    artwork_url,
                    status
                FROM jukebox_songs
                WHERE status = 'approved'
                ORDER BY artist, title
                LIMIT 100
            `);
        }

        const result = await statement.all();

        return json({
            success: true,
            songs: result.results || []
        });

    } catch (error) {
        console.error("Jukebox library:", error);
        return fail("Library unavailable", 503);
    }
}

/* ============================================
   PRIVATE CUSTOMER ENDPOINTS
============================================ */

function authenticationRequired() {
    return fail(
        "Customer authentication required",
        401
    );
}

/* ============================================
   ADMINISTRATOR ENDPOINTS
============================================ */

function adminRequired() {
    return fail(
        "Administrator authentication required",
        401
    );
}

/* ============================================
   PAYHIP CHECKOUT
============================================ */

function checkoutUnavailable() {
    return fail(
        "Payhip checkout is not configured",
        503
    );
}

/* ============================================
   PAYHIP WEBHOOK
============================================ */

function webhookUnavailable() {
    return fail(
        "Payhip webhook verification is not configured",
        503
    );
}

/* ============================================
   ROUTER
============================================ */

const jukebox = {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);

        const path =
            url.pathname.replace(/\/+$/, "") || "/";

        if (
            path !== API &&
            !path.startsWith(API + "/")
        ) {
            return fail("Endpoint not found", 404);
        }

        const method = request.method;

        // PUBLIC GET ROUTES

        if (method === "GET") {
            if (path === `${API}/health`) {
                return health(env);
            }

            if (path === `${API}/search`) {
                return searchSongs(url);
            }

            if (path === `${API}/stats`) {
                return getStats(env);
            }

            if (path === `${API}/library`) {
                return getLibrary(env, url);
            }

            // CUSTOMER ACCOUNT ROUTES

            if (path === `${API}/requests`) {
                return authenticationRequired();
            }

            if (path === `${API}/payments`) {
                return authenticationRequired();
            }

            if (
                /^\/api\/jukebox\/requests\/[a-zA-Z0-9_-]+$/.test(path)
            ) {
                return authenticationRequired();
            }

            if (
                /^\/api\/jukebox\/payments\/[a-zA-Z0-9_-]+$/.test(path)
            ) {
                return authenticationRequired();
            }

            // ADMIN ROUTES

            if (path.startsWith(`${API}/admin/`)) {
                return adminRequired();
            }

            return fail("Endpoint not found", 404);
        }

        // PAYHIP PAYMENT NOTIFICATIONS

        if (
            method === "POST" &&
            path === `${API}/payhip/webhook`
        ) {
            return webhookUnavailable();
        }

        // CHECKOUT

        if (
            method === "POST" &&
            path === `${API}/checkout`
        ) {
            return checkoutUnavailable();
        }

        // CUSTOMER REQUEST CREATION

        if (
            method === "POST" &&
            path === `${API}/requests`
        ) {
            return authenticationRequired();
        }

        // ADMINISTRATOR ACTIONS

        if (
            ["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
            path.startsWith(`${API}/admin/`)
        ) {
            return adminRequired();
        }

        return fail("Method not allowed", 405);
    }
};

export default jukebox;
