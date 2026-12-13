class RadioMenu {
    constructor() {
        if (window.radioMenu) {
            return window.radioMenu;
        }

        this.open = false;

        this.menuItems = [
            { id: 'home', label: 'Home', icon: '🏠' },
            { id: 'about', label: 'About The Station', icon: '📻' },
            { id: 'jukebox', label: 'Boardwalk Jukebox', icon: '🎵' },
            { id: 'uses', label: 'Ways To Listen', icon: '🛹' },
            { id: 'support', label: 'Support The Station', icon: '💙' },
            {
                id: 'boardwalk',
                label: 'BoardwalkClay.party',
                icon: '🌐',
                url: 'https://boardwalkclay.party',
                external: true
            }
        ];

        this.loadCSS();
        this.build();
        this.bindEvents();

        window.radioMenu = this;
    }

    loadCSS() {
        if (document.querySelector('link[data-radio-menu-css]')) {
            return;
        }

        const link = document.createElement('link');

        link.rel = 'stylesheet';
        link.href = '/css/radio-menu.css';
        link.dataset.radioMenuCss = 'true';

        document.head.appendChild(link);
    }

    build() {
        const btn = document.createElement('button');

        btn.id = 'radioMenuBtn';
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Open radio menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'radioDrawer');

        btn.innerHTML = `
            <img
                src="/img/puff/puff-hears.jpg"
                alt=""
                draggable="false"
            >

            <span class="radio-menu-indicator">
                <span></span>
                <span></span>
                <span></span>
            </span>
        `;

        document.body.appendChild(btn);

        const backdrop = document.createElement('div');

        backdrop.id = 'radioMenuBackdrop';
        backdrop.setAttribute('aria-hidden', 'true');

        document.body.appendChild(backdrop);

        const drawer = document.createElement('nav');

        drawer.id = 'radioDrawer';
        drawer.setAttribute(
            'aria-label',
            'Boardwalk Skate Radio Navigation'
        );
        drawer.setAttribute('aria-hidden', 'true');
        drawer.setAttribute('inert', '');

        drawer.innerHTML = `
            <div class="radio-menu-content">

                <div class="radio-menu-header">

                    <div class="radio-menu-brand">

                        <span class="radio-menu-brand-title">
                            BOARDWALK
                        </span>

                        <span class="radio-menu-brand-subtitle">
                            SKATE RADIO
                        </span>

                    </div>

                    <button
                        type="button"
                        id="radioMenuClose"
                        class="radio-menu-close"
                        aria-label="Close Menu"
                    >
                        ✕
                    </button>

                </div>

                <div class="radio-menu-navigation">

                    ${this.menuItems.map(item => {

                        if (item.external) {
                            return `
                                <a
                                    class="radio-menu-item radio-menu-external"
                                    href="${item.url}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >

                                    <span class="radio-menu-icon">
                                        ${item.icon}
                                    </span>

                                    <span class="radio-menu-label">
                                        ${item.label}
                                    </span>

                                    <span class="radio-menu-arrow">
                                        ↗
                                    </span>

                                </a>
                            `;
                        }

                        return `
                            <button
                                type="button"
                                class="radio-menu-item"
                                data-panel="${item.id}"
                            >

                                <span class="radio-menu-icon">
                                    ${item.icon}
                                </span>

                                <span class="radio-menu-label">
                                    ${item.label}
                                </span>

                                <span class="radio-menu-arrow">
                                    ›
                                </span>

                            </button>
                        `;

                    }).join('')}

                </div>

                <div class="radio-menu-footer">

                    <span class="radio-menu-footer-title">
                        BOARDWALK SKATE RADIO
                    </span>

                    <span class="radio-menu-footer-subtitle">
                        Keep Rolling. Keep Listening.
                    </span>

                </div>

            </div>
        `;

        document.body.appendChild(drawer);

        this.btn = btn;
        this.drawer = drawer;
        this.backdrop = backdrop;
        this.closeBtn =
            drawer.querySelector('#radioMenuClose');
    }

    bindEvents() {

        this.btn.addEventListener(
            'click',
            () => this.toggle()
        );

        this.closeBtn.addEventListener(
            'click',
            () => this.closeMenu()
        );

        this.backdrop.addEventListener(
            'click',
            () => this.closeMenu()
        );

        this.drawer.addEventListener(
            'click',
            event => {

                const button =
                    event.target.closest(
                        'button[data-panel]'
                    );

                if (!button) {
                    return;
                }

                this.navigate(
                    button.dataset.panel
                );

            }
        );

        document.addEventListener(
            'keydown',
            event => {

                if (!this.open) {
                    return;
                }

                if (event.key === 'Escape') {
                    this.closeMenu();
                }

            }
        );
    }

    navigate(panel) {

        switch (panel) {

            case 'home':
                window.location.href =
                    '/radio/';
                break;

            case 'about':
                window.location.href =
                    '/pages/about.html';
                break;

            case 'jukebox':
                window.location.href =
                    '/pages/jukebox.html';
                break;

            case 'uses':
                window.location.href =
                    '/pages/uses.html';
                break;

            case 'support':
                window.location.href =
                    '/pages/support.html';
                break;

            default:
                return;

        }

    }

    openMenu() {

        if (this.open) {
            return;
        }

        this.open = true;

        this.drawer.removeAttribute('inert');

        this.drawer.setAttribute(
            'aria-hidden',
            'false'
        );

        this.btn.setAttribute(
            'aria-expanded',
            'true'
        );

        document.body.classList.add(
            'radio-menu-open'
        );

    }

    closeMenu() {

        if (!this.open) {
            return;
        }

        this.open = false;

        this.drawer.setAttribute(
            'aria-hidden',
            'true'
        );

        this.drawer.setAttribute(
            'inert',
            ''
        );

        this.btn.setAttribute(
            'aria-expanded',
            'false'
        );

        document.body.classList.remove(
            'radio-menu-open'
        );

    }

    toggle() {

        if (this.open) {
            this.closeMenu();
        } else {
            this.openMenu();
        }

    }

    destroy() {

        this.closeMenu();

        this.btn?.remove();
        this.drawer?.remove();
        this.backdrop?.remove();

        delete window.radioMenu;

    }
}

function initializeRadioMenu() {

    if (!window.radioMenu) {
        new RadioMenu();
    }

}

if (document.readyState === 'loading') {

    document.addEventListener(
        'DOMContentLoaded',
        initializeRadioMenu,
        { once: true }
    );

} else {

    initializeRadioMenu();

}

export default RadioMenu;
