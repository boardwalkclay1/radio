/* BOARDWALK JUKEBOX - MEMBER CONTROLLER */

(() => {
    "use strict";

    const BASE = "/jukebox/members/pages/";
    const API = "/api/jukebox/auth";

    const routes = {
        dash: BASE + "dash.html",
        signup: BASE + "signup.html",
        login: BASE + "login.html",
        forgot: BASE + "forgot-password.html"
    };

    const $ = id => document.getElementById(id);

    function showStatus(id, message) {
        const element = $(id);
        if (element) element.textContent = message;
    }

    async function api(path, method = "GET", data) {
        const options = {
            method,
            credentials: "include",
            headers: {
                "Accept": "application/json"
            }
        };

        if (data !== undefined) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(data);
        }

        const response = await fetch(API + path, options);

        const contentType =
            response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
            throw new Error(
                "The Jukebox account service is not available."
            );
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Request failed."
            );
        }

        return result;
    }

    async function checkMember() {
        try {
            const result = await api("/me");

            if (!result.user) {
                location.replace(routes.login);
                return;
            }

            $("dashGreeting").textContent =
                `Welcome, ${result.user.username}!`;

            showStatus(
                "dashStatus",
                "Your Jukebox membership is connected."
            );

            $("logoutButton").hidden = false;

        } catch (error) {
            showStatus("dashStatus", error.message);
        }
    }

    function setupSignup() {
        const form = $("jukeboxSignupForm");
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            const username = $("signupUsername").value.trim();
            const email = $("signupEmail").value.trim();
            const password = $("signupPassword").value;
            const confirm = $("signupConfirm").value;

            if (password !== confirm) {
                showStatus(
                    "signupStatus",
                    "Passwords do not match."
                );
                return;
            }

            showStatus("signupStatus", "Creating account...");

            try {
                const result = await api("/signup", "POST", {
                    username,
                    email,
                    password
                });

                if (result.requiresVerification) {
                    showStatus(
                        "signupStatus",
                        "Check your email to verify your account."
                    );
                    form.reset();
                    return;
                }

                location.href = routes.dash;

            } catch (error) {
                showStatus("signupStatus", error.message);
            }
        });
    }

    function setupLogin() {
        const form = $("jukeboxLoginForm");
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            showStatus("loginStatus", "Signing in...");

            try {
                await api("/login", "POST", {
                    email: $("loginEmail").value.trim(),
                    password: $("loginPassword").value
                });

                location.href = routes.dash;

            } catch (error) {
                showStatus("loginStatus", error.message);
            }
        });
    }

    function setupRecovery() {
        const form = $("jukeboxForgotForm");
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            showStatus(
                "recoveryStatus",
                "Submitting reset request..."
            );

            try {
                await api("/forgot-password", "POST", {
                    email: $("recoveryEmail").value.trim()
                });

                showStatus(
                    "recoveryStatus",
                    "If an account exists for that email, " +
                    "password reset instructions will be sent."
                );

                form.reset();

            } catch (error) {
                showStatus("recoveryStatus", error.message);
            }
        });
    }

    function setupLogout() {
        $("logoutButton")?.addEventListener(
            "click",
            async () => {
                try {
                    await api("/logout", "POST", {});
                    location.replace(routes.login);
                } catch (error) {
                    showStatus("dashStatus", error.message);
                }
            }
        );
    }

    document.addEventListener("DOMContentLoaded", () => {
        const page = document.body.dataset.page;

        if (page === "dash") {
            checkMember();
            setupLogout();
        }

        if (page === "signup") setupSignup();
        if (page === "login") setupLogin();
        if (page === "forgot-password") setupRecovery();
    });
})();
