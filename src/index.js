/* ============================================
   BOARDWALK SKATE RADIO
   MAIN CLOUDFLARE WORKER
============================================ */

import bidWars from "./modules/bid-wars.js";
import jukebox from "./modules/jukebox.js";

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const path = url.pathname;

        // =====================================
        // BID WARS API
        // =====================================

        if (
            path === "/api/bid-wars" ||
            path.startsWith("/api/bid-wars/")
        ) {
            return bidWars.fetch(request, env, ctx);
        }

        // =====================================
        // JUKEBOX API
        // =====================================

        if (
            path === "/api/jukebox" ||
            path.startsWith("/api/jukebox/")
        ) {
            return jukebox.fetch(request, env, ctx);
        }

        // =====================================
        // OTHER API ROUTES
        // =====================================

        if (path.startsWith("/api/")) {
            return Response.json(
                {
                    success: false,
                    error: "API endpoint not found"
                },
                {
                    status: 404,
                    headers: {
                        "Cache-Control": "no-store",
                        "X-Content-Type-Options": "nosniff"
                    }
                }
            );
        }

        // =====================================
        // RADIO WEBSITE AND STATIC FILES
        // =====================================

        if (env.ASSETS) {
            return env.ASSETS.fetch(request);
        }

        return new Response("Not Found", {
            status: 404
        });
    }
};
