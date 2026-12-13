class RadioMenu {
    constructor() {
        this.open = false;
        this.activePanel = 'home';

        this.menuItems = [
            {
                id: 'home',
                label: 'Home',
                icon: '🏠'
            },
            {
                id: 'about',
                label: 'About the Station',
                icon: '📻'
            },
            {
                id: 'updates',
                label: 'Station Updates',
                icon: '📢'
            },
            {
                id: 'contact',
                label: 'Contact the Station',
                icon: '✉️'
            },
            {
                id: 'boardwalk',
                label: 'BoardwalkClay.party',
                icon: '🌐',
                url: 'https://boardwalkclay.party',
                external: true
            }
        ];

        this.build();
        this.bindEvents();
        this.setActivePanel(this.activePanel);
    }

    // ==============================
    // BUILD MENU
    // ==============================

    build() {
        // MENU BUTTON

        const btn = document.createElement('button');

        btn.id = 'radioMenuBtn';
        btn.type = 'button';

        btn.setAttribute('aria-label', 'Open radio menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'radioDrawer');

        btn.innerHTML = `
            <img
                src="/radio/img/puffy/BSR-girl.jpg"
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
            'Boardwalk Skate Radio navigation'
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
                        aria-label="Close menu"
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

        this.btn = btn;
        this.drawer = drawer;
        this.backdrop = backdrop;

        this.closeBtn = drawer.querySelector(
            '#radioMenuClose'
        );
    }

    // ==============================
    // EVENTS
    // ==============================

    bindEvents() {
        this.btn.addEventListener('click', () => {
            this.toggle();
        });

        this.closeBtn.addEventListener('click', () => {
            this.closeMenu();
        });

        this.backdrop.addEventListener('click', () => {
            this.closeMenu();
        });

        this.drawer.addEventListener('click', event => {
            const button = event.target.closest(
                'button[data-panel]'
            );

            if (!button) return;

            this.navigate(button.dataset.panel);
        });

        this.drawer.addEventListener('click', event => {
            if (event.target.closest('a.radio-menu-external')) {
                this.closeMenu();
            }
        });

        document.addEventListener('keydown', event => {
            if (!this.open) return;

            if (event.key === 'Escape') {
                this.closeMenu();
                this.btn.focus();
            }

            if (event.key === 'Tab') {
                this.trapFocus(event);
            }
        });

        window.addEventListener('radio:open-menu', () => {
            this.openMenu();
        });

        window.addEventListener('radio:close-menu', () => {
            this.closeMenu();
        });

        window.addEventListener('radio:toggle-menu', () => {
            this.toggle();
        });

        window.addEventListener('radio:panel-changed', event => {
            const panel = typeof event.detail === 'string'
                ? event.detail
                : event.detail?.panel;

            if (panel) {
                this.setActivePanel(panel);
            }
        });
    }

    // ==============================
    // NAVIGATION
    // ==============================

    navigate(panel) {
        const exists = this.menuItems.some(
            item => item.id === panel && !item.external
        );

        if (!exists) return;

        this.setActivePanel(panel);

        window.dispatchEvent(
            new CustomEvent('radio:navigate', {
                detail: panel
            })
        );

        this.closeMenu();
    }

    // ==============================
    // ACTIVE PANEL
    // ==============================

    setActivePanel(panel) {
        const exists = this.menuItems.some(
            item => item.id === panel && !item.external
        );

        if (!exists) return;

        this.activePanel = panel;

        this.drawer
            .querySelectorAll('button[data-panel]')
            .forEach(button => {
                const active = button.dataset.panel === panel;

                button.classList.toggle('active', active);

                if (active) {
                    button.setAttribute('aria-current', 'page');
                } else {
                    button.removeAttribute('aria-current');
                }
            });
    }

    // ==============================
    // OPEN MENU
    // ==============================

    openMenu() {
        if (this.open) return;

        this.open = true;

        this.drawer.removeAttribute('inert');
        this.drawer.setAttribute('aria-hidden', 'false');

        document.body.classList.add('radio-menu-open');

        this.btn.setAttribute('aria-expanded', 'true');
        this.btn.setAttribute('aria-label', 'Close radio menu');

        window.dispatchEvent(
            new CustomEvent('radio:menu-open')
        );

        this.closeBtn.focus();
    }

    // ==============================
    // CLOSE MENU
    // ==============================

    closeMenu() {
        if (!this.open) return;

        this.open = false;

        if (this.drawer.contains(document.activeElement)) {
            this.btn.focus();
        }

        document.body.classList.remove('radio-menu-open');

        this.btn.setAttribute('aria-expanded', 'false');
        this.btn.setAttribute('aria-label', 'Open radio menu');

        this.drawer.setAttribute('aria-hidden', 'true');
        this.drawer.setAttribute('inert', '');

        window.dispatchEvent(
            new CustomEvent('radio:menu-close')
        );
    }

    // ==============================
    // TOGGLE
    // ==============================

    toggle() {
        if (this.open) {
            this.closeMenu();
        } else {
            this.openMenu();
        }
    }

    // ==============================
    // KEYBOARD FOCUS
    // ==============================

    trapFocus(event) {
        const focusable = Array.from(
            this.drawer.querySelectorAll(
                'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), not([tabindex="-1"])'
            )
        ).filter(element => element.getClientRects().length > 0);

        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (
            event.shiftKey &&
            document.activeElement === first
        ) {
            event.preventDefault();
            last.focus();
        }

        else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {
            event.preventDefault();
            first.focus();
        }
    }

    // ==============================
    // DESTROY
    // ==============================

    destroy() {
        this.closeMenu();

        this.btn.remove();
        this.drawer.remove();
        this.backdrop.remove();

        document.body.classList.remove('radio-menu-open');

        if (window.radioMenu === this) {
            delete window.radioMenu;
        }
    }
}

// ==============================
// INITIALIZE
// ==============================

const radioMenu = new RadioMenu();

window.radioMenu = radioMenu;

export default RadioMenu;
