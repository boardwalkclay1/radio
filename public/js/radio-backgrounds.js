class RadioBackgrounds {
    constructor() {
        this.container = document.getElementById("bgCycle");

        this.images = [];
        this.index = 0;
        this.timer = null;

        // 30 seconds between image changes
        this.interval = 30000;

        // 10-second fade transition
        this.fadeDuration = 10000;

        this.shuffle = true;
        this.activeImage = null;
        this.transitioning = false;
        this.destroyed = false;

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

            // Fixed timing: 30-second display, 10-second fade
            this.interval = 30000;
            this.fadeDuration = 10000;

            this.shuffle = config.shuffle !== false;

            if (this.shuffle) {
                this.shuffleImages();
            }

            this.setupContainer();

            await this.showFirstImage();

            console.log(
                "Boardwalk Skate Radio Backgrounds Ready"
            );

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

        image.src = src;

        return image;
    }

    loadImage(src) {
        return new Promise((resolve, reject) => {
            const image = this.createImage(src);

            image.onload = () => resolve(image);

            image.onerror = () => {
                reject(new Error(`Background failed: ${src}`));
            };

            if (image.complete) {
                if (image.naturalWidth > 0) {
                    resolve(image);
                } else {
                    reject(new Error(`Background failed: ${src}`));
                }
            }
        });
    }

    async showFirstImage() {
        for (let attempts = 0; attempts < this.images.length; attempts++) {
            try {
                const image = await this.loadImage(
                    this.images[this.index]
                );

                if (this.destroyed) return;

                image.style.transition = "none";
                image.style.opacity = "1";

                this.container.appendChild(image);

                this.activeImage = image;

                this.startTimer();

                return;

            } catch (error) {
                console.warn(error.message);

                this.index = (this.index + 1) % this.images.length;
            }
        }

        console.error("No background images could be loaded.");
    }

    startTimer() {
        this.stopTimer();

        if (this.destroyed || this.images.length < 2) return;

        this.timer = setTimeout(() => {
            this.next();
        }, this.interval);
    }

    stopTimer() {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    async next() {
        if (
            this.destroyed ||
            this.transitioning ||
            this.images.length < 2
        ) {
            return;
        }

        this.stopTimer();
        this.transitioning = true;

        let nextIndex = this.index;
        let nextImage = null;

        // Try each remaining image until one loads.
        for (let attempts = 0; attempts < this.images.length - 1; attempts++) {
            nextIndex = (nextIndex + 1) % this.images.length;

            try {
                nextImage = await this.loadImage(
                    this.images[nextIndex]
                );

                break;

            } catch (error) {
                console.warn(error.message);
            }
        }

        if (this.destroyed) return;

        if (!nextImage) {
            this.transitioning = false;
            this.startTimer();
            return;
        }

        const previousImage = this.activeImage;

        // Put the new image above the previous image.
        nextImage.style.zIndex = "1";

        if (previousImage) {
            previousImage.style.zIndex = "0";
        }

        this.container.appendChild(nextImage);

        // Begin the 10-second crossfade.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (this.destroyed) return;

                nextImage.style.opacity = "1";
            });
        });

        await new Promise(resolve => {
            setTimeout(resolve, this.fadeDuration);
        });

        if (this.destroyed) return;

        if (previousImage) {
            previousImage.remove();
        }

        nextImage.style.zIndex = "0";

        this.activeImage = nextImage;
        this.index = nextIndex;
        this.transitioning = false;

        // Shuffle after completing the full playlist.
        if (
            this.shuffle &&
            this.index === this.images.length - 1
        ) {
            const current = this.images[this.index];

            this.shuffleImages();

            this.index = this.images.indexOf(current);
        }

        // Hold the new image for 30 seconds.
        this.startTimer();
    }

    pause() {
        this.stopTimer();
    }

    resume() {
        if (!this.transitioning) {
            this.startTimer();
        }
    }

    destroy() {
        this.destroyed = true;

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
