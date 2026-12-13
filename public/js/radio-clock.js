class RadioClock {
    constructor() {
        if (window.radioClock) {
            return window.radioClock;
        }

        this.container = null;
        this.timer = null;

        this.init();

        window.radioClock = this;
    }

    init() {
        this.loadStyles();
        this.build();
        this.update();

        this.timer = setInterval(() => {
            this.update();
        }, 1000);
    }

    loadStyles() {
        if (document.getElementById("radioClockStyles")) return;

        const style = document.createElement("style");
        style.id = "radioClockStyles";

        style.textContent = `
            #radioClock {
                position: fixed;
                left: 50%;
                bottom: 25px;
                transform: translateX(-50%);
                z-index: 100;

                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 6px;

                padding: 18px 35px;
                border-radius: 22px;

                background: rgba(0, 0, 0, 0.55);
                backdrop-filter: blur(15px);
                -webkit-backdrop-filter: blur(15px);

                border: 1px solid rgba(255, 255, 255, 0.12);

                box-shadow:
                    0 0 30px rgba(0, 0, 0, 0.7),
                    0 0 25px rgba(255, 77, 196, 0.15);

                pointer-events: none;
                text-align: center;
                font-family: 'Outfit', sans-serif;
            }

            .radio-clock-time {
                display: flex;
                align-items: baseline;
                justify-content: center;

                color: #fff;
                font-size: clamp(36px, 5vw, 76px);
                font-weight: 900;
                line-height: 1;

                font-variant-numeric: tabular-nums;
                letter-spacing: 2px;

                text-shadow:
                    0 0 15px rgba(0, 180, 216, 0.6),
                    0 0 30px rgba(255, 77, 196, 0.35);
            }

            .radio-clock-seconds {
                color: #ff4dc4;
                font-size: 0.48em;
                margin-left: 4px;
            }

            .radio-clock-period {
                color: #00b4d8;
                font-size: 0.28em;
                margin-left: 10px;
                font-weight: 700;
            }

            .radio-clock-date {
                color: #fff;
                font-size: clamp(12px, 1.5vw, 18px);
                font-weight: 600;
                letter-spacing: 2px;
                text-transform: uppercase;
            }

            .radio-clock-label {
                color: #ff4dc4;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 4px;
            }

            .radio-clock-separator {
                animation: radioClockBlink 1s ease-in-out infinite;
            }

            @keyframes radioClockBlink {
                0%, 100% {
                    opacity: 1;
                }

                50% {
                    opacity: 0.35;
                }
            }

            @media (max-width: 768px) {
                #radioClock {
                    bottom: 20px;
                    padding: 14px 22px;
                }

                .radio-clock-time {
                    font-size: clamp(30px, 7vw, 48px);
                }

                .radio-clock-date {
                    font-size: 12px;
                    letter-spacing: 1px;
                }
            }

            @media (max-width: 480px) {
                #radioClock {
                    bottom: 12px;
                    padding: 12px 15px;
                    max-width: calc(100vw - 120px);
                    width: max-content;
                }

                .radio-clock-time {
                    font-size: clamp(22px, 6vw, 32px);
                    letter-spacing: 0;
                }

                .radio-clock-date {
                    font-size: 10px;
                    letter-spacing: 0;
                }

                .radio-clock-label {
                    font-size: 8px;
                    letter-spacing: 2px;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .radio-clock-separator {
                    animation: none;
                }
            }
        `;

        document.head.appendChild(style);
    }

    build() {
        const existing = document.getElementById("radioClock");

        if (existing) {
            this.container = existing;
        } else {
            this.container = document.createElement("div");
            this.container.id = "radioClock";
            document.body.appendChild(this.container);
        }

        this.container.setAttribute(
            "aria-label",
            "Current local date and time"
        );

        this.container.innerHTML = `
            <div class="radio-clock-label">
                BOARDWALK SKATE RADIO
            </div>

            <div class="radio-clock-time">
                <span id="clockHours">12</span>
                <span class="radio-clock-separator">:</span>
                <span id="clockMinutes">00</span>
                <span class="radio-clock-seconds" id="clockSeconds">
                    00
                </span>
                <span class="radio-clock-period" id="clockPeriod">
                    AM
                </span>
            </div>

            <div class="radio-clock-date" id="clockDate"></div>
        `;

        this.hours = this.container.querySelector("#clockHours");
        this.minutes = this.container.querySelector("#clockMinutes");
        this.seconds = this.container.querySelector("#clockSeconds");
        this.period = this.container.querySelector("#clockPeriod");
        this.date = this.container.querySelector("#clockDate");
    }

    update() {
        const now = new Date();

        let hours = now.getHours();

        const minutes = now.getMinutes();
        const seconds = now.getSeconds();

        const period = hours >= 12 ? "PM" : "AM";

        hours = hours % 12 || 12;

        this.hours.textContent = String(hours).padStart(2, "0");
        this.minutes.textContent = String(minutes).padStart(2, "0");
        this.seconds.textContent = String(seconds).padStart(2, "0");
        this.period.textContent = period;

        this.date.textContent = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        }).format(now);
    }

    destroy() {
        clearInterval(this.timer);

        this.container?.remove();

        if (window.radioClock === this) {
            delete window.radioClock;
        }
    }
}

// INITIALIZE

function initializeRadioClock() {
    if (!window.radioClock) {
        window.radioClock = new RadioClock();
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeRadioClock,
        { once: true }
    );
} else {
    initializeRadioClock();
}

export default RadioClock;
