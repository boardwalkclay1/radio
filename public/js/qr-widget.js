class RadioQRWidget {
    constructor() {
        if (window.radioQRWidget) return window.radioQRWidget;

        this.url = 'https://skateradio.app/';
        this.container = null;

        this.init();

        window.radioQRWidget = this;
    }

    async init() {
        this.loadStyles();
        this.build();
        await this.loadQRLibrary();
        this.generateQR();
    }

    loadStyles() {
        if (document.getElementById('radioQRStyles')) return;

        const style = document.createElement('style');
        style.id = 'radioQRStyles';

        style.textContent = `
            #radioQRWidget {
                position: fixed;
                inset: 0;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(0, 0, 0, .85);
                backdrop-filter: blur(12px);
                z-index: 10000;
                font-family: 'Outfit', sans-serif;
            }

            #radioQRWidget.open {
                display: flex;
            }

            .radio-qr-card {
                position: relative;
                width: 100%;
                max-width: 360px;
                padding: 30px 24px;
                border-radius: 22px;
                background: #08141d;
                border: 1px solid #00b4d8;
                box-shadow: 0 0 35px rgba(0, 180, 216, .3);
                text-align: center;
                color: white;
            }

            .radio-qr-card h2 {
                margin: 0 0 10px;
                color: #53dfff;
                font-size: 25px;
                font-weight: 900;
            }

            .radio-qr-card p {
                margin: 0 0 20px;
                color: #c7dce5;
                font-size: 14px;
            }

            #radioQRCode {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 230px;
                height: 230px;
                max-width: 100%;
                margin: 0 auto 20px;
                padding: 12px;
                border-radius: 12px;
                background: white;
            }

            #radioQRCode img,
            #radioQRCode canvas {
                max-width: 100%;
                height: auto;
            }

            .radio-qr-actions {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }

            .radio-qr-actions button,
            .radio-qr-actions a {
                display: block;
                padding: 13px;
                border: 1px solid #00b4d8;
                border-radius: 10px;
                background: rgba(0, 180, 216, .15);
                color: white;
                font: inherit;
                font-weight: 700;
                text-decoration: none;
                cursor: pointer;
            }

            .radio-qr-actions button:hover,
            .radio-qr-actions a:hover {
                background: #00b4d8;
                color: black;
            }

            #radioQRClose {
                position: absolute;
                top: 10px;
                right: 14px;
                border: 0;
                background: transparent;
                color: white;
                font-size: 26px;
                cursor: pointer;
            }

            #radioQRStatus {
                margin: 12px 0 0;
                min-height: 18px;
                color: #53dfff;
                font-size: 13px;
            }
        `;

        document.head.appendChild(style);
    }

    build() {
        this.container = document.createElement('div');
        this.container.id = 'radioQRWidget';
        this.container.setAttribute('role', 'dialog');
        this.container.setAttribute('aria-modal', 'true');
        this.container.setAttribute('aria-label', 'Share Boardwalk Skate Radio');

        this.container.innerHTML = `
            <div class="radio-qr-card">

                <button
                    type="button"
                    id="radioQRClose"
                    aria-label="Close QR Code"
                >×</button>

                <h2>BOARDWALK SKATE RADIO</h2>

                <p>Scan to listen. Keep Rolling. Keep Listening.</p>

                <div id="radioQRCode"></div>

                <div class="radio-qr-actions">

                    <button type="button" id="radioQRCopy">
                        COPY RADIO LINK
                    </button>

                    <button type="button" id="radioQRShare">
                        SHARE RADIO
                    </button>

                    <a
                        href="https://skateradio.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        OPEN RADIO
                    </a>

                </div>

                <p id="radioQRStatus" role="status"></p>

            </div>
        `;

        document.body.appendChild(this.container);

        this.container.querySelector('#radioQRClose')
            .addEventListener('click', () => this.close());

        this.container.querySelector('#radioQRCopy')
            .addEventListener('click', () => this.copyLink());

        this.container.querySelector('#radioQRShare')
            .addEventListener('click', () => this.share());

        this.container.addEventListener('click', event => {
            if (event.target === this.container) {
                this.close();
            }
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && this.container.classList.contains('open')) {
                this.close();
            }
        });

        window.addEventListener('radio:show-qr', () => this.open());
    }

    loadQRLibrary() {
        if (window.QRCode) return Promise.resolve();

        return new Promise((resolve, reject) => {
            const script = document.createElement('script');

            script.src =
                'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';

            script.onload = resolve;
            script.onerror = reject;

            document.head.appendChild(script);
        });
    }

    generateQR() {
        const target = this.container.querySelector('#radioQRCode');

        if (!window.QRCode) {
            target.textContent = 'QR code unavailable.';
            return;
        }

        target.replaceChildren();

        new QRCode(target, {
            text: this.url,
            width: 206,
            height: 206,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
    }

    open() {
        this.container.classList.add('open');
        this.container.querySelector('#radioQRClose').focus();
    }

    close() {
        this.container.classList.remove('open');
    }

    async copyLink() {
        const status = this.container.querySelector('#radioQRStatus');

        try {
            await navigator.clipboard.writeText(this.url);
            status.textContent = 'Radio link copied!';
        } catch {
            window.prompt('Copy the radio link:', this.url);
        }
    }

    async share() {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Boardwalk Skate Radio',
                    text: 'Listen to Boardwalk Skate Radio!',
                    url: this.url
                });
            } catch (error) {
                if (error.name !== 'AbortError') {
                    this.copyLink();
                }
            }
        } else {
            this.copyLink();
        }
    }
}

function initializeRadioQRWidget() {
    if (!window.radioQRWidget) {
        new RadioQRWidget();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeRadioQRWidget,
        { once: true }
    );
} else {
    initializeRadioQRWidget();
}
