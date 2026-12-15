class RadioShare {
    constructor() {
        this.url = 'https://skateradio.app/';
        this.qrImage = '/img/qr/radio-qr.png';

        this.build();
        this.bindEvents();
    }

    build() {
        if (document.getElementById('radioShareModal')) return;

        const modal = document.createElement('div');
        modal.id = 'radioShareModal';

        modal.innerHTML = `
            <div class="radio-share-card">

                <button
                    type="button"
                    class="radio-share-close"
                    aria-label="Close"
                >×</button>

                <h2>BOARDWALK SKATE RADIO</h2>

                <p>Keep Rolling. Keep Listening.</p>

                <img
                    src="${this.qrImage}"
                    alt="Scan to listen to Boardwalk Skate Radio"
                    class="radio-share-qr"
                >

                <div class="radio-share-actions">

                    <button type="button" id="radioShareNative">
                        SHARE RADIO
                    </button>

                    <button type="button" id="radioShareCopy">
                        COPY LINK
                    </button>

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

        this.modal.addEventListener('click', event => {
            if (event.target === this.modal) this.close();
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') this.close();
        });

        window.addEventListener('radio:share', () => this.open());
    }

    open() {
        this.modal.classList.add('open');
    }

    close() {
        this.modal.classList.remove('open');
    }

    async share() {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Boardwalk Skate Radio',
                    text: 'Keep Rolling. Keep Listening.',
                    url: this.url
                });
            } catch (error) {
                if (error.name !== 'AbortError') {
                    this.copy();
                }
            }
        } else {
            this.copy();
        }
    }

    async copy() {
        try {
            await navigator.clipboard.writeText(this.url);

            this.modal.querySelector('#radioShareStatus')
                .textContent = 'Link copied!';
        } catch {
            window.prompt('Copy this link:', this.url);
        }
    }
}

function initializeRadioShare() {
    if (!window.radioShare) {
        window.radioShare = new RadioShare();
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
