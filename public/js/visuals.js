export async function loadPlayerVisual() {
    try {
        const player = document.getElementById('visualPlayer');
        if (!player) {
            console.error('Player visual failed: #visualPlayer not found');
            return;
        }

        const response = await fetch('/radio/data/players-visuals.json');
        if (!response.ok) {
            throw new Error(`Visuals request failed: ${response.status}`);
        }

        const config = await response.json();
        const entries = Object.entries(config.visuals);

        let index = entries.findIndex(([key]) => key === config.active);
        if (index === -1) index = 0;

        // Validate visuals
        if (entries.some(([, visual]) => !visual || typeof visual.src !== 'string')) {
            console.error('Player visual failed: invalid visuals');
            return;
        }

        const showVisual = () => {
            const visual = entries[index][1];

            // Clear previous content
            player.innerHTML = '';

            // Create an IMG element INSIDE the container
            const img = document.createElement('img');
            img.src = visual.src;
            img.alt = '';
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'cover';
            img.style.pointerEvents = 'none';

            // Rotation support
            if (visual.rotate === true) {
                img.classList.add('player-rotate');
            }

            player.appendChild(img);
        };

        // Show first visual
        showVisual();

        // Cycle visuals
        if (entries.length > 1) {
            window.setInterval(() => {
                index = (index + 1) % entries.length;
                showVisual();
            }, 12000);
        }

    } catch (err) {
        console.error('Player visual failed:', err);
    }
}

export default loadPlayerVisual;
