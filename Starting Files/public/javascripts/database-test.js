
document.addEventListener('DOMContentLoaded', async () => {

    const STATES = ['unlearned', 'learning', 'memorized'];

    const LABELS = {
        unlearned: 'Unlearned',
        learning: 'Learning',
        memorized: 'Memorized'
    };

    const algList = document.getElementById('algList');
    const filterButtons = document.querySelectorAll('.filter-btn');

    let isLoggedIn = false;


    // Retrieve saved progress if the visitor is logged in
    async function loadProgress() {

        const response = await fetch('/api/progress', {
            credentials: 'same-origin'
        });

        if (response.status === 401) {
            isLoggedIn = false;
            return {};
        }

        if (!response.ok) {
            throw new Error('Failed to retrieve saved progress.');
        }

        isLoggedIn = true;

        const progress = await response.json();

        const progressMap = {};

        progress.forEach(record => {
            progressMap[record.algorithm_id] = record.status;
        });

        return progressMap;
    }


    // Apply the currently selected filter
    function applyFilter() {

        const activeButton =
            document.querySelector('.filter-btn.active');

        const filter = activeButton.dataset.filter;

        const rows = document.querySelectorAll('.alg-row');

        rows.forEach(row => {

            row.style.display =
                filter === 'all' || row.dataset.status === filter
                    ? 'grid'
                    : 'none';

        });
    }


    // Retrieve algorithms and optional user progress
    async function loadAlgorithms() {

        try {

            const algorithmResponse = await fetch('/api/algorithms');

            if (!algorithmResponse.ok) {
                throw new Error('Failed to retrieve algorithms.');
            }

            const algorithms = await algorithmResponse.json();

            const progressMap = await loadProgress();

            algList.innerHTML = '';

            algorithms.forEach(algorithm => {

                const row = document.createElement('div');

                row.className = 'alg-row';

                const savedStatus =
                    progressMap[algorithm.algorithm_id] || 'unlearned';

                row.dataset.status = savedStatus;
                row.dataset.algorithmId = algorithm.algorithm_id;

                const visualCubeURL =
                    `https://visualcube.api.cubing.net/visualcube.php?fmt=svg&bg=t&cc=black&size=250&pzl=3&view=plan&sch=yddddd&case=${encodeURIComponent(algorithm.notation)}`

                row.innerHTML = `
                    <div class="case-img">
                        <img
                            src="${visualCubeURL}"
                            alt="${algorithm.name} case"
                            width="150"
                        >
                    </div>

                    <span class="case-name">
                        ${algorithm.name}
                    </span>

                    <div class="case-alg">
                        <div class="algorithm-notation">
                            ${algorithm.notation}
                        </div>

                        <twisty-player
                            alg="${algorithm.notation}"
                            experimental-setup-alg="x2"
                            experimental-setup-anchor="end"
                            experimental-stickering-mask-orbits="EDGES:IIIIOOOOIIII,CORNERS:IIIIOOOO,CENTERS:IIIII-"
                            experimental-stickering-mask-orbits="EDGES:DDDDOOOODDDD,CORNERS:DDDDOOOO,CENTERS:DDDDD-"
                            hint-facelets="none"
                            background="none">
                        </twisty-player>
                    </div>

                    <div class="case-status">
                        <button class="status ${savedStatus}">
                            <span class="status-text">
                                ${LABELS[savedStatus]}
                            </span>
                        </button>
                    </div>
                `;

                algList.appendChild(row);

            });

            if (algorithms.length === 0) {
                algList.textContent = 'No algorithms found.';
            }

            applyFilter();

        } catch (error) {

            console.error('Error loading algorithms:', error);
            algList.textContent = error.message;

        }
    }


    // Change status for everyone; save only for logged-in users
    algList.addEventListener('click', async (e) => {

        const button = e.target.closest('.status');

        if (!button || button.disabled) return;

        const row = button.closest('.alg-row');

        const algorithmId = row.dataset.algorithmId;

        const currentStatus = row.dataset.status;

        const nextIndex =
            (STATES.indexOf(currentStatus) + 1) % STATES.length;

        const nextStatus = STATES[nextIndex];

        // Logged-out visitors get temporary, local changes
        if (!isLoggedIn) {

            row.dataset.status = nextStatus;

            button.className = `status ${nextStatus}`;

            button.querySelector('.status-text').textContent =
                LABELS[nextStatus];

            applyFilter();

            return;
        }

        // Logged-in visitors save changes to PostgreSQL
        button.disabled = true;

        try {

            const response = await fetch('/api/progress', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    algorithm_id: Number(algorithmId),
                    status: nextStatus
                })
            });

            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.error || 'Failed to save progress.');
            }

            row.dataset.status = nextStatus;

            button.className = `status ${nextStatus}`;

            button.querySelector('.status-text').textContent =
                LABELS[nextStatus];

            applyFilter();

        } catch (error) {

            console.error('Error saving progress:', error);
            alert(error.message);

        } finally {

            button.disabled = false;

        }
    });


    // Filter algorithms
    filterButtons.forEach(button => {

        button.addEventListener('click', () => {

            filterButtons.forEach(b =>
                b.classList.remove('active')
            );

            button.classList.add('active');

            applyFilter();

        });
    });


    // Initial database load
    await loadAlgorithms();

});
