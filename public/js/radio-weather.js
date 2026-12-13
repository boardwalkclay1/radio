class RadioWeather {
    constructor() {
        if (window.radioWeather) {
            return window.radioWeather;
        }

        this.loading = false;
        this.bindEvents();

        window.radioWeather = this;
    }

    bindEvents() {
        document.addEventListener("click", event => {
            const button = event.target.closest("#getRadioWeather");

            if (!button) return;

            this.getWeather();
        });
    }

    async getWeather() {
        if (this.loading) return;

        const button = document.getElementById("getRadioWeather");
        const result = document.getElementById("radioWeatherResult");

        if (!button || !result) return;

        if (!navigator.geolocation) {
            result.textContent = "Location is not supported by this browser.";
            return;
        }

        this.loading = true;
        button.disabled = true;
        button.textContent = "CHECKING WEATHER...";
        result.textContent = "Requesting your location...";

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

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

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
            const weather = data.current;

            if (!weather || !Number.isFinite(weather.temperature_2m)) {
                throw new Error("Weather information unavailable.");
            }

            this.displayWeather(weather);

        } catch (error) {
            result.textContent =
                error.code === 1
                    ? "Location permission was denied. No location was saved."
                    : "Unable to retrieve your local weather. Please try again.";

            console.warn("RadioWeather:", error.message);

        } finally {
            this.loading = false;

            const currentButton = document.getElementById("getRadioWeather");

            if (currentButton) {
                currentButton.disabled = false;
                currentButton.textContent = "↻ REFRESH WEATHER";
            }
        }
    }

    getConditions(code) {
        if (code === 0) return "Clear skies";
        if ([1, 2, 3].includes(code)) return "Partly cloudy";
        if ([45, 48].includes(code)) return "Foggy";
        if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
        if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rainy";
        if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snowy";
        if ([95, 96, 99].includes(code)) return "Thunderstorms";

        return "Changing conditions";
    }

    getOutfit(weather) {
        const feelsLike = Number.isFinite(weather.apparent_temperature)
            ? weather.apparent_temperature
            : weather.temperature_2m;

        const wind = weather.wind_speed_10m || 0;
        const code = weather.weather_code;

        let top;
        let bottom;

        if (feelsLike < 35) {
            top = "🧥 Heavy coat and warm layers";
            bottom = "👖 Long pants";
        } else if (feelsLike < 50) {
            top = "🧥 Warm jacket or coat";
            bottom = "👖 Long pants";
        } else if (feelsLike < 62) {
            top = "🧶 Sweater or light jacket";
            bottom = "👖 Long pants";
        } else if (feelsLike < 72) {
            top = "👕 Light sweater or long sleeves";
            bottom = "👖 Pants or shorts";
        } else if (feelsLike < 82) {
            top = "👕 T-shirt";
            bottom = "🩳 Shorts or lightweight pants";
        } else {
            top = "👕 Lightweight, breathable shirt";
            bottom = "🩳 Shorts";
        }

        const extras = [];

        if (wind >= 15) {
            extras.push("💨 Consider a wind-resistant layer.");
        }

        if (
            [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]
                .includes(code)
        ) {
            extras.push("☔ Bring rain protection.");
        }

        if ([71, 73, 75, 77, 85, 86].includes(code)) {
            extras.push("❄️ Wear warm footwear and watch for slippery surfaces.");
        }

        if ([95, 96, 99].includes(code)) {
            extras.push("⚡ Avoid outdoor skating during thunderstorms.");
        }

        return {
            top,
            bottom,
            extras
        };
    }

    displayWeather(weather) {
        const result = document.getElementById("radioWeatherResult");

        if (!result) return;

        const temperature = Math.round(weather.temperature_2m);

        const feelsLike = Number.isFinite(weather.apparent_temperature)
            ? Math.round(weather.apparent_temperature)
            : temperature;

        const wind = Math.round(weather.wind_speed_10m || 0);

        const conditions = this.getConditions(weather.weather_code);
        const outfit = this.getOutfit(weather);

        result.replaceChildren();

        const temperatureElement = document.createElement("div");
        temperatureElement.className = "weather-temperature";
        temperatureElement.textContent = `${temperature}°F`;

        const details = document.createElement("p");
        details.className = "weather-details";
        details.textContent =
            `${conditions} • Feels like ${feelsLike}°F • Wind ${wind} mph`;

        const outfitBox = document.createElement("div");
        outfitBox.className = "weather-outfit";

        const heading = document.createElement("h3");
        heading.textContent = "WHAT SHOULD I WEAR?";

        const top = document.createElement("p");
        top.textContent = outfit.top;

        const bottom = document.createElement("p");
        bottom.textContent = outfit.bottom;

        outfitBox.append(heading, top, bottom);

        outfit.extras.forEach(message => {
            const extra = document.createElement("p");
            extra.textContent = message;
            outfitBox.appendChild(extra);
        });

        const note = document.createElement("p");
        note.textContent =
            "Clothing suggestions are general guidance. Consider your comfort and planned activity.";

        const credit = document.createElement("small");
        credit.className = "weather-credit";

        const link = document.createElement("a");
        link.href = "https://open-meteo.com/";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open-Meteo";

        credit.append("Weather data: ", link);

        result.append(
            temperatureElement,
            details,
            outfitBox,
            note,
            credit
        );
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
