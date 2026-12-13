class RadioWeather {
    constructor() {
        if (window.radioWeather) return window.radioWeather;

        this.storageKey = "bsr_weather_permission";
        this.duration = 30 * 24 * 60 * 60 * 1000;
        this.loading = false;
        this.lastUpdate = 0;
        this.refreshInterval = 30 * 60 * 1000;

        this.init();
        window.radioWeather = this;
    }

    init() {
        document.addEventListener("click", event => {
            if (event.target.closest("#getRadioWeather")) {
                this.showPermissionRequest();
            }

            if (event.target.closest("#weatherAllow")) {
                this.enableWeather();
            }

            if (event.target.closest("#weatherDecline")) {
                this.showMessage("Weather personalization is off.");
            }

            if (event.target.closest("#weatherDisable")) {
                this.disableWeather();
            }

            if (event.target.closest("#weatherRefresh")) {
                this.refreshWeather();
            }
        });

        // Detect when the SPA loads the weather page.
        const observer = new MutationObserver(() => {
            this.checkWeatherPage();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.observer = observer;

        this.checkWeatherPage();
    }

    getSavedPermission() {
        try {
            const saved = localStorage.getItem(this.storageKey);

            if (!saved) return null;

            const data = JSON.parse(saved);

            if (
                !Number.isFinite(data.expires) ||
                Date.now() >= data.expires ||
                !Number.isFinite(data.latitude) ||
                !Number.isFinite(data.longitude)
            ) {
                localStorage.removeItem(this.storageKey);
                return null;
            }

            return data;

        } catch {
            return null;
        }
    }

    checkWeatherPage() {
        const result = document.getElementById("radioWeatherResult");

        if (!result || result.dataset.weatherInitialized) return;

        result.dataset.weatherInitialized = "true";

        const saved = this.getSavedPermission();

        if (saved) {
            this.loadWeather(saved.latitude, saved.longitude);
        }
    }

    showPermissionRequest() {
        const result = document.getElementById("radioWeatherResult");

        if (!result) return;

        result.innerHTML = `
            <div class="weather-outfit">

                <h3>🌤️ YOUR PERSONAL WEATHER</h3>

                <p>
                    Would you like Boardwalk Skate Radio
                    to remember your local weather preferences
                    for the next 30 days?
                </p>

                <p>
                    We'll show current conditions, available
                    forecasts, and suggestions for what to wear.
                </p>

                <p>
                    Your approximate location will be stored
                    only in this browser and sent to the
                    weather provider when checking conditions.
                </p>

                <button
                    type="button"
                    id="weatherAllow"
                    class="weather-button">
                    YES, ENABLE FOR 30 DAYS
                </button>

                <button
                    type="button"
                    id="weatherDecline"
                    class="weather-button">
                    NOT NOW
                </button>

            </div>
        `;
    }

    async enableWeather() {
        if (this.loading) return;

        if (!navigator.geolocation) {
            this.showMessage("Location is unavailable in this browser.");
            return;
        }

        this.loading = true;
        this.showMessage("Waiting for location permission...");

        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(
                    resolve,
                    reject,
                    {
                        enableHighAccuracy: false,
                        timeout: 12000,
                        maximumAge: 300000
                    }
                );
            });

            // Store approximate coordinates locally.
            const latitude = Number(
                position.coords.latitude.toFixed(2)
            );

            const longitude = Number(
                position.coords.longitude.toFixed(2)
            );

            const saved = {
                latitude,
                longitude,
                expires: Date.now() + this.duration
            };

            localStorage.setItem(
                this.storageKey,
                JSON.stringify(saved)
            );

            await this.loadWeather(latitude, longitude);

        } catch (error) {
            this.showMessage(
                error.code === 1
                    ? "Location permission denied. Weather remains off."
                    : "Unable to get your location. Please try again."
            );

        } finally {
            this.loading = false;
        }
    }

    async refreshWeather() {
        const saved = this.getSavedPermission();

        if (!saved) {
            this.showPermissionRequest();
            return;
        }

        await this.loadWeather(saved.latitude, saved.longitude);
    }

    async loadWeather(latitude, longitude) {
        const result = document.getElementById("radioWeatherResult");

        if (!result) return;

        result.textContent = "Loading your local weather...";

        try {
            const params = new URLSearchParams({
                latitude: String(latitude),
                longitude: String(longitude),
                current: [
                    "temperature_2m",
                    "apparent_temperature",
                    "relative_humidity_2m",
                    "precipitation",
                    "weather_code",
                    "wind_speed_10m"
                ].join(","),
                daily: [
                    "temperature_2m_max",
                    "temperature_2m_min",
                    "weather_code",
                    "precipitation_probability_max"
                ].join(","),
                forecast_days: "16",
                temperature_unit: "fahrenheit",
                wind_speed_unit: "mph",
                timezone: "auto"
            });

            const response = await fetch(
                `https://api.open-meteo.com/v1/forecast?${params}`
            );

            if (!response.ok) {
                throw new Error("Weather service unavailable.");
            }

            const data = await response.json();

            if (!data.current) {
                throw new Error("Current weather unavailable.");
            }

            this.lastUpdate = Date.now();

            this.displayWeather(data);

        } catch (error) {
            console.warn("RadioWeather:", error);
            this.showMessage(
                "Weather is temporarily unavailable. Please try again."
            );
        }
    }

    getConditions(code) {
        if (code === 0) return "Clear skies";
        if ([1, 2, 3].includes(code)) return "Cloudy";
        if ([45, 48].includes(code)) return "Foggy";
        if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
        if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
        if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
        if ([95, 96, 99].includes(code)) return "Thunderstorms";

        return "Changing conditions";
    }

    getClothing(feelsLike, code, wind) {
        const suggestions = [];

        if (feelsLike < 35) {
            suggestions.push("🧥 Heavy coat");
            suggestions.push("🧶 Warm sweater");
            suggestions.push("👖 Long pants");
        } else if (feelsLike < 50) {
            suggestions.push("🧥 Warm jacket");
            suggestions.push("👖 Long pants");
        } else if (feelsLike < 62) {
            suggestions.push("🧶 Sweater or light jacket");
            suggestions.push("👖 Long pants");
        } else if (feelsLike < 72) {
            suggestions.push("👕 Light layers");
            suggestions.push("👖 Pants or shorts");
        } else {
            suggestions.push("👕 Lightweight shirt");
            suggestions.push("🩳 Shorts");
        }

        if (wind >= 15) {
            suggestions.push("💨 Wind-resistant layer");
        }

        if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
            suggestions.push("☔ Rain protection");
        }

        if ([95, 96, 99].includes(code)) {
            suggestions.push("⚡ Stay indoors during thunderstorms");
        }

        return suggestions;
    }

    displayWeather(data) {
        const result = document.getElementById("radioWeatherResult");

        if (!result) return;

        const weather = data.current;

        const temperature = Math.round(weather.temperature_2m);
        const feelsLike = Math.round(
            weather.apparent_temperature ?? weather.temperature_2m
        );

        const wind = Math.round(weather.wind_speed_10m ?? 0);
        const conditions = this.getConditions(weather.weather_code);

        const clothing = this.getClothing(
            feelsLike,
            weather.weather_code,
            wind
        );

        const saved = this.getSavedPermission();

        const daysRemaining = saved
            ? Math.ceil((saved.expires - Date.now()) / 86400000)
            : 0;

        result.innerHTML = `
            <div class="weather-temperature">
                ${temperature}°F
            </div>

            <p class="weather-details">
                ${conditions}<br>
                Feels like ${feelsLike}°F<br>
                Wind ${wind} mph
            </p>

            <div class="weather-outfit">
                <h3>WHAT SHOULD I WEAR?</h3>

                ${clothing.map(item => `<p>${item}</p>`).join("")}
            </div>

            <p class="weather-details">
                Weather personalization:
                ${daysRemaining} days remaining
            </p>

            <button
                type="button"
                id="weatherRefresh"
                class="weather-button">
                ↻ REFRESH WEATHER
            </button>

            <button
                type="button"
                id="weatherDisable"
                class="weather-button">
                TURN OFF WEATHER
            </button>

            <small class="weather-credit">
                Weather data:
                <a href="https://open-meteo.com/"
                   target="_blank"
                   rel="noopener noreferrer">
                    Open-Meteo
                </a>
            </small>
        `;
    }

    showMessage(message) {
        const result = document.getElementById("radioWeatherResult");

        if (result) {
            result.textContent = message;
        }
    }

    disableWeather() {
        localStorage.removeItem(this.storageKey);
        this.lastUpdate = 0;

        this.showMessage(
            "Weather personalization has been turned off."
        );
    }

    destroy() {
        this.observer?.disconnect();

        if (window.radioWeather === this) {
            delete window.radioWeather;
        }
    }
}

function initializeRadioWeather() {
    if (!window.radioWeather) {
        window.radioWeather = new RadioWeather();
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeRadioWeather,
        { once: true }
    );
} else {
    initializeRadioWeather();
}

export default RadioWeather;
