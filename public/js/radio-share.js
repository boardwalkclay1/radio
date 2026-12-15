class RadioShare {
    constructor() {
        if (window.radioShare) return window.radioShare;

        this.url = 'https://skateradio.app/';
        this.qrImage = '/img/qr/radio-qr.png';
        this.modal = null;
        this.previousFocus = null;

        this.loadStyles();
        this.build();
        this.bindEvents();

        window.radioShare = this;
    }

    loadStyles() {
        if (document.getElementById('radioShareStyles')) return;

        const style = document.createElement('style');
        style.id = 'radioShareStyles';

        style.textContent = `
            #radioShareModal {
                position: fixed;
                inset: 0;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(0,0,0,.88);
                backdrop-filter: blur(12px);
                z-index: 10000;
                font-family: 'Outfit', sans-serif;
            }

            #radioShareModal.open {
                display: flex;
            }

            .radio-share-card {
                position: relative;
                width: 100%;
                max-width: 400px;
                max-height: 90vh;
                overflow-y: auto;
                padding: 30px 24px;
                border: 1px solid #00b4d8;
                border-radius: 22px;
                background: #08141d;
                box-shadow: 0 0 35px rgba(0,180,216,.3);
                color: white;
                text-align: center;
            }

            .radio-share-card h2 {
                margin: 0 0 10px;
                color: #53dfff;
                font-size: 25px;
                font-weight: 900;
            }

            .radio-share-card p {
                margin: 0 0 20px;
                color: #c7dce5;
                font-size: 14px;
            }

            .radio-share-qr {
                display: block;
                width: 230px;
                max-width: 100%;
                height: auto;
                margin: 20px auto;
                padding: 12px;
                border-radius: 12px;
                background: white;
            }

            .radio-share-actions {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 10px;
            }

            .radio-share-actions button,
            .radio-share-actions a {
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 48px;
                padding: 12px;
                border: 1px solid #00b4d8;
                border-radius: 10px;
                background: rgba(0,180,216,.15);
                color: white;
                font: inherit;
                font-size: 13px;
                font-weight: 700;
                text-decoration: none;
                cursor: pointer;
                transition: .25s ease;
            }

            .radio-share-actions button:hover,
            .radio-share-actions a:hover {
                background: #00b4d8;
                color: black;
            }

            .radio-share-primary {
                grid-column: 1 / -1;
            }

            .radio-share-close {
                position: absolute;
                top: 10px;
                right: 14px;
                border: none;
                background: transparent;
                color: white;
                font-size: 28px;
                cursor: pointer;
            }

            #radioShareStatus {
                margin: 15px 0 0;
                min-height: 18px;
                color: #53dfff;
                font-size: 13px;
            }

            .radio-share-close:focus-visible,
            .radio-share-actions button:focus-visible,
            .radio-share-actions a:focus-visible {
                outline: 2px solid #ff4dc4;
                outline-offset: 3px;
            }

            @media (max-width: 480px) {
                .radio-share-card {
                    padding: 25px 18px;
                }

                .radio-share-card h2 {
                    font-size: 21px;
                }

                .radio-share-qr {
                    width: 200px;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .radio-share-actions button,
                .radio-share-actions a {
                    transition: none;
                }
            }
        `;

        document.head.appendChild(style);
    }

    build() {
        const existing = document.getElementById('radioShareModal');

        if (existing) {
            this.modal = existing;
            return;
        }

        const modal = document.createElement('div');

        modal.id = 'radioShareModal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', 'Share Boardwalk Skate Radio');
        modal.setAttribute('aria-hidden', 'true');

        const text = encodeURIComponent(
            'Listen to Boardwalk Skate Radio! Keep Rolling. Keep Listening.'
        );

        const url = encodeURIComponent(this.url);

        modal.innerHTML = `
            <div class="radio-share-card">

                <button
                    type="button"
                    class="radio-share-close"
                    aria-label="Close Share"
                >×</button>

                <h2>BOARDWALK SKATE RADIO</h2>

                <p>Keep Rolling. Keep Listening.</p>

                <img
                    src="${this.qrImage}"
                    alt="QR code for Boardwalk Skate Radio"
                    class="radio-share-qr"
                >

                <div class="radio-share-actions">

                    <button
                        type="button"
                        id="radioShareNative"
                        class="radio-share-primary"
                    >
                        📲 SHARE RADIO
                    </button>

                    <button
                        type="button"
                        id="radioShareCopy"
                    >
                        🔗 COPY LINK
                    </button>

                    <button
                        type="button"
                        id="radioShareDownload"
                    >
                        📥 SAVE QR CODE
                    </button>

                    <a
                        href="https://www.facebook.com/sharer/sharer.php?u=${url}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        FACEBOOK
                    </a>

                    <a
                        href="https://api.whatsapp.com/send?text=${text}%20${url}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        WHATSAPP
                    </a>

                    <a
                        href="https://twitter.com/intent/tweet?text=${text}&url=${url}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        X / TWITTER
                    </a>

                    <a
                        href="mailto:?subject=${encodeURIComponent('Boardwalk Skate Radio')}&body=${text}%0A${url}"
                    >
                        EMAIL
                    </a>

                </div>

                <p id="radioShareStatus" role="status"></p>

            </div>
        `;

        document.body.appendChild(modal);

        this.modal = modal;
    }

    bindEvents() {
        this.modal.querySelector('.radio-share-close')
            .addEventListener('click', () => this.close());

        this.modal.querySelector('#radioShareNative')
            .addEventListener('click', () => this.share());

        this.modal.querySelector('#radioShareCopy')
            .addEventListener('click', () => this.copy());

        this.modal.querySelector('#radioShareDownload')
            .addEventListener('click', () => this.downloadQR());

        this.modal.addEventListener('click', event => {
            if (event.target === this.modal) {
                this.close();
            }
        });

        document.addEventListener('keydown', event => {
            if (!this.modal.classList.contains('open')) return;

            if (event.key === 'Escape') {
                this.close();
            }

            if (event.key === 'Tab') {
                const focusable = Array.from(
                    this.modal.querySelectorAll('button, a[href]')
                ).filter(element => !element.disabled);

                if (!focusable.length) return;

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (
                    !event.shiftKey &&
                    document.activeElement === last
                ) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        window.addEventListener('radio:share', () => this.open());
    }

    open() {
        this.previousFocus = document.activeElement;

        this.modal.classList.add('open');
        this.modal.setAttribute('aria-hidden', 'false');

        this.modal.querySelector('#radioShareStatus').textContent = '';
        this.modal.querySelector('.radio-share-close').focus();
    }

    close() {
        this.modal.classList.remove('open');
        this.modal.setAttribute('aria-hidden', 'true');

        if (this.previousFocus?.isConnected) {
            this.previousFocus.focus();
        }
    }

    async share() {
        const shareData = {
            title: 'Boardwalk Skate Radio',
            text: 'Keep Rolling. Keep Listening.',
            url: this.url
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (error) {
                if (error.name !== 'AbortError') {
                    await this.copy();
                }
            }
        } else {
            await this.copy();
        }
    }

    async copy() {
        const status = this.modal.querySelector('#radioShareStatus');

        try {
            await navigator.clipboard.writeText(this.url);
            status.textContent = 'Radio link copied!';
        } catch {
            window.prompt('Copy the radio link:', this.url);
        }
    }

    async downloadQR() {
        const status = this.modal.querySelector('#radioShareStatus');

        try {
            const response = await fetch(this.qrImage);

            if (!response.ok) {
                throw new Error('QR image unavailable');
            }

            const blob = await response.blob();
            const objectURL = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = objectURL;
            link.download = 'boardwalk-skate-radio-qr.png';

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(objectURL), 1000);

            status.textContent = 'QR code downloaded!';
        } catch (error) {
            status.textContent = 'Unable to download QR code.';
            console.error('Radio QR download:', error);
        }
    }
}

function initializeRadioShare() {
    if (!window.radioShare) {
        new RadioShare();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener(
        'DOMContentLoaded',
        initializeRadioShare,
        { once: true }
    );
} else {
    initializeRadioShare();
}
