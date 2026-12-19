:root {
    --bg: #07141d;
    --panel: #102631;
    --hover: #173845;
    --cyan: #59e5ff;
    --green: #b7ff68;
    --text: #edfaff;
    --muted: #abc5cf;
    --border: rgba(89,229,255,.2);
}

* {
    box-sizing: border-box;
}

body {
    margin: 0;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
    font-family: system-ui, Arial, sans-serif;
}

button, input, textarea {
    font: inherit;
}

a {
    color: var(--cyan);
}

.admin-layout {
    display: grid;
    grid-template-columns: 250px minmax(0,1fr);
    min-height: 100vh;
}

.sidebar {
    padding: 25px 18px;
    background: #0b202a;
    border-right: 1px solid var(--border);
}

.brand {
    color: var(--cyan);
    font-size: 1.2rem;
    font-weight: 900;
    margin-bottom: 25px;
}

.brand small {
    display: block;
    color: var(--muted);
    font-size: .75rem;
    letter-spacing: 2px;
}

.sidebar-nav {
    display: grid;
    gap: 5px;
}

.sidebar-nav a {
    display: block;
    padding: 11px 13px;
    border-radius: 9px;
    color: var(--muted);
    text-decoration: none;
    font-size: .88rem;
}

.sidebar-nav a:hover,
.sidebar-nav a.active {
    background: var(--hover);
    color: var(--cyan);
}

.admin-main {
    min-width: 0;
    padding: 28px;
}

h1 {
    margin: 5px 0;
    font-size: clamp(1.8rem,4vw,2.7rem);
}

h2 {
    color: var(--cyan);
    font-size: 1.2rem;
}

.subtitle {
    color: var(--muted);
    line-height: 1.6;
}

.admin-grid {
    display: grid;
    grid-template-columns: repeat(
        auto-fit,
        minmax(220px,1fr)
    );
    gap: 16px;
    margin-top: 25px;
}

.admin-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 150px;
    padding: 22px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 16px;
    color: var(--text);
    text-decoration: none;
}

.admin-card:hover {
    background: var(--hover);
    border-color: var(--cyan);
}

.admin-card h3 {
    margin: 0;
    color: var(--cyan);
}

.admin-card p {
    margin: 0;
    color: var(--muted);
    font-size: .9rem;
    line-height: 1.5;
}

.admin-panel {
    margin: 22px 0;
    padding: 22px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 16px;
}

.admin-notice {
    margin: 20px 0;
    padding: 15px 18px;
    border-left: 3px solid var(--green);
    background: rgba(89,229,255,.08);
    color: var(--muted);
    line-height: 1.6;
}

.admin-form {
    max-width: 720px;
}

.admin-form label {
    display: block;
    margin: 15px 0 6px;
    font-weight: 700;
}

.admin-form input,
.admin-form textarea,
.admin-search {
    display: block;
    width: 100%;
    padding: 13px;
    background: #071923;
    color: white;
    border: 1px solid var(--border);
    border-radius: 10px;
}

.admin-form textarea {
    min-height: 110px;
    resize: vertical;
}

.admin-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 20px 0;
}

.admin-button {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    padding: 12px 18px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--hover);
    color: white;
    text-decoration: none;
    font-weight: 700;
    cursor: pointer;
}

.admin-button:hover {
    border-color: var(--cyan);
}

.admin-button.primary {
    background: var(--cyan);
    color: #051118;
}

.admin-table-wrap {
    overflow-x: auto;
}

.admin-table {
    width: 100%;
    border-collapse: collapse;
}

.admin-table th,
.admin-table td {
    padding: 13px;
    text-align: left;
    border-bottom: 1px solid var(--border);
}

.admin-table th {
    color: var(--cyan);
}

.admin-table td {
    overflow-wrap: anywhere;
}

.admin-status {
    color: var(--green);
    min-height: 20px;
}

[hidden] {
    display: none !important;
}

@media (max-width: 800px) {
    .admin-layout {
        grid-template-columns: 1fr;
    }

    .sidebar {
        border-right: none;
        border-bottom: 1px solid var(--border);
    }

    .sidebar-nav {
        display: flex;
        overflow-x: auto;
    }

    .sidebar-nav a {
        white-space: nowrap;
    }

    .admin-main {
        padding: 18px;
    }
}
