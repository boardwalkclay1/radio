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
        if (
            document.querySelector(
                'link[data-radio-menu-css]'
            ) ||
            document.querySelector(
                'link[href="/css/radio-menu.css"]'
            )
        ) {
            return;
        }

        const link = document.createElement('link');

        link.rel = 'stylesheet';
        link.href = '/css/radio-menu.css';
        link.dataset.radioMenuCss = 'true';

        document.head.appendChild(link);
    }

    build() {
        // BACKDROP

        const backdrop = document.createElement('div');

        backdrop.id = 'radioMenuBackdrop';
        backdrop.setAttribute('aria-hidden', 'true');

        document.body.appendChild(backdrop);

        // DRAWER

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
                                aria-label="${item.label}"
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

        this.drawer = drawer;
        this.backdrop = backdrop;

        this.closeBtn = drawer.querySelector(
            '#radioMenuClose'
        );
    }

    bindEvents() {
        // BOOMBOX BUTTON 5 OPENS THE MENU

        this.handleToggle = () => {
            this.toggle();
        };

        this.handleOpen = () => {
            this.openMenu();
        };

        this.handleClose = () => {
            this.closeMenu();
        };

        window.addEventListener(
            'radio:toggle-menu',
            this.handleToggle
        );

        window.addEventListener(
            'radio:open-menu',
            this.handleOpen
        );

        window.addEventListener(
            'radio:close-menu',
            this.handleClose
        );

        // CLOSE BUTTON

        this.closeBtn.addEventListener(
            'click',
            () => this.closeMenu()
        );

        // BACKDROP

        this.backdrop.addEventListener(
            'click',
            () => this.closeMenu()
        );

        // NAVIGATION

        this.drawer.addEventListener(
            'click',
            event => {
                const button = event.target.closest(
                    'button[data-panel]'
                );

                if (button) {
                    this.navigate(button.dataset.panel);
                    return;
                }

                if (
                    event.target.closest(
                        'a.radio-menu-external'
                    )
                ) {
                    this.closeMenu();
                }
            }
        );

        // ESCAPE KEY

        this.handleKeydown = event => {
            if (!this.open) return;

            if (event.key === 'Escape') {
                this.closeMenu();
                return;
            }

            if (event.key === 'Tab') {
                this.trapFocus(event);
            }
        };

        document.addEventListener(
            'keydown',
            this.handleKeydown
        );
    }

    navigate(panel) {
        const pages = {
            home: '/',
            about: '/pages/about.html',
            jukebox: '/pages/jukebox.html',
            uses: '/pages/uses.html',
            support: '/pages/support.html'
        };

        const destination = pages[panel];

        if (!destination) return;

        this.closeMenu();

        window.location.href = destination;
    }

    openMenu() {
        if (this.open) return;

        this.open = true;

        this.drawer.removeAttribute('inert');

        this.drawer.setAttribute(
            'aria-hidden',
            'false'
        );

        document.body.classList.add(
            'radio-menu-open'
        );

        const menuButton = document.querySelector(
            '.bsr-menu'
        );

        if (menuButton) {
            menuButton.setAttribute(
                'aria-expanded',
                'true'
            );

            menuButton.setAttribute(
                'aria-controls',
                'radioDrawer'
            );
        }

        this.closeBtn.focus();

        window.dispatchEvent(
            new CustomEvent('radio:menu-open')
        );
    }

    closeMenu() {
        if (!this.open) return;

        this.open = false;

        const menuButton = document.querySelector(
            '.bsr-menu'
        );

        if (this.drawer.contains(document.activeElement)) {
            if (menuButton) {
                menuButton.focus();
            } else {
                document.activeElement.blur();
            }
        }

        this.drawer.setAttribute(
            'aria-hidden',
            'true'
        );

        this.drawer.setAttribute(
            'inert',
            ''
        );

        document.body.classList.remove(
            'radio-menu-open'
        );

        if (menuButton) {
            menuButton.setAttribute(
                'aria-expanded',
                'false'
            );
        }

        window.dispatchEvent(
            new CustomEvent('radio:menu-close')
        );
    }

    toggle() {
        if (this.open) {
            this.closeMenu();
        } else {
            this.openMenu();
        }
    }

    trapFocus(event) {
        const focusable = Array.from(
            this.drawer.querySelectorAll(
                'button:not([disabled]), a[href]'
            )
        ).filter(
            element => element.getClientRects().length > 0
        );

        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (
            event.shiftKey &&
            document.activeElement === first
        ) {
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

    destroy() {
        this.closeMenu();

        window.removeEventListener(
            'radio:toggle-menu',
            this.handleToggle
        );

        window.removeEventListener(
            'radio:open-menu',
            this.handleOpen
        );

        window.removeEventListener(
            'radio:close-menu',
            this.handleClose
        );

        document.removeEventListener(
            'keydown',
            this.handleKeydown
        );

        this.drawer.remove();
        this.backdrop.remove();

        document.body.classList.remove(
            'radio-menu-open'
        );

        if (window.radioMenu === this) {
            delete window.radioMenu;
        }
    }
}

// INITIALIZE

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
