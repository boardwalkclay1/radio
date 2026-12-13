class RadioBackgrounds {
    constructor() {
        this.container = document.getElementById("bgCycle");

        this.images = [];
        this.index = 0;
        this.timer = null;

        this.interval = 10000;
        this.fadeDuration = 2000;
        this.shuffle = true;

        this.activeImage = null;
        this.transitioning = false;

        this.init();
    }

    async init() {
        if (!this.container) {
            console.warn("RadioBackgrounds: #bgCycle not found.");
            return;
        }

        try {
            const response = await fetch("/data/radio-backgrounds.json");

            if (!response.ok) {
                throw new Error("Could not load background JSON.");
            }

            const config = await response.json();

            if (!config.enabled || !Array.isArray(config.images)) {
                return;
            }

            this.images = config.images.filter(
                image => typeof image === "string" && image.trim()
            );

            if (!this.images.length) return;

            this.interval = Math.max(
                3000,
                Number(config.interval) || 10000
            );

            this.fadeDuration = Math.max(
                0,
                Number(config.fadeDuration) || 2000
            );

            this.fadeDuration = Math.min(
                this.fadeDuration,
                this.interval - 500
            );

            this.shuffle = config.shuffle !== false;

            if (this.shuffle) {
                this.shuffleImages();
            }

            this.setupContainer();
            this.showFirstImage();

            console.log("Boardwalk Skate Radio Backgrounds Ready");

        } catch (error) {
            console.error("RadioBackgrounds:", error);
        }
    }

    setupContainer() {
        Object.assign(this.container.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: "0",
            backgroundColor: "#000"
        });

        this.container.innerHTML = "";
    }

    shuffleImages() {
        for (let i = this.images.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [this.images[i], this.images[j]] =
                [this.images[j], this.images[i]];
        }
    }

    createImage(src) {
        const image = document.createElement("img");

        image.src = src;
        image.alt = "";
        image.decoding = "async";

        Object.assign(image.style, {
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            opacity: "0",
            transition: `opacity ${this.fadeDuration}ms ease-in-out`,
            pointerEvents: "none"
        });

        return image;
    }

    showFirstImage() {
        const image = this.createImage(this.images[this.index]);

        image.onload = () => {
            image.style.opacity = "1";
            this.activeImage = image;
            this.startTimer();
        };

        image.onerror = () => {
            console.warn("Background failed:", image.src);
            image.remove();
            this.skipFirstImage();
        };

        this.container.appendChild(image);
    }

    skipFirstImage() {
        this.index++;

        if (this.index >= this.images.length) {
            console.error("No background images could be loaded.");
            return;
        }

        this.showFirstImage();
    }

    startTimer() {
        this.stopTimer();

        if (this.images.length < 2) return;

        this.timer = setInterval(() => {
            this.next();
        }, this.interval);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    next() {
        if (this.transitioning || this.images.length < 2) return;

        this.transitioning = true;

        this.index++;

        if (this.index >= this.images.length) {
            this.index = 0;

            if (this.shuffle) {
                this.shuffleImages();
            }
        }

        this.fadeTo(this.images[this.index]);
    }

    fadeTo(src) {
        const nextImage = this.createImage(src);
        const previousImage = this.activeImage;

        nextImage.onload = () => {
            this.container.appendChild(nextImage);

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    nextImage.style.opacity = "1";

                    if (previousImage) {
                        previousImage.style.opacity = "0";
                    }
                });
            });

            setTimeout(() => {
                if (previousImage) {
                    previousImage.remove();
                }

                this.activeImage = nextImage;
                this.transitioning = false;

            }, this.fadeDuration);
        };

        nextImage.onerror = () => {
            console.warn("Background failed:", src);

            nextImage.remove();
            this.transitioning = false;
        };
    }

    pause() {
        this.stopTimer();
    }

    resume() {
        this.startTimer();
    }

    destroy() {
        this.stopTimer();

        this.container?.replaceChildren();

        this.activeImage = null;
        this.images = [];

        if (window.radioBackgrounds === this) {
            delete window.radioBackgrounds;
        }
    }
}

// INITIALIZE

function initializeRadioBackgrounds() {
    if (!window.radioBackgrounds) {
        window.radioBackgrounds = new RadioBackgrounds();
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeRadioBackgrounds,
        { once: true }
    );
} else {
    initializeRadioBackgrounds();
}

export default RadioBackgrounds;
