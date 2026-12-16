
document.addEventListener('DOMContentLoaded', async () => {

    const STATES = ['unlearned', 'learning', 'memorized'];

    const LABELS = {
        unlearned: 'Unlearned',
        learning: 'Learning',
        memorized: 'Memorized'
    };

    const algList = document.getElementById('algList');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const categoryLinks = document.querySelectorAll('.nav a[href="#oll"], .nav a[href="#pll"]');

    let isLoggedIn = false;

    // store values for switching between OLL and PPL categories
    let allAlgorithms = [];
    let progressMap = {};
    let activeCategory = 'OLL';

    // Store independent timer states for each algorithm
    const timerStates = new Map();

    // Store saved attempts for each algorithm
    const savedAttempts = new Map();


    // Format milliseconds as MM:SS.mmm
    function formatTime(milliseconds) {

        const minutes = Math.floor(milliseconds / 60000);
        const seconds = Math.floor((milliseconds % 60000) / 1000);
        const ms = Math.floor(milliseconds % 1000);

        return (
            String(minutes).padStart(2, '0') + ':' +
            String(seconds).padStart(2, '0') + '.' +
            String(ms).padStart(3, '0')
        );
    }


    // Retrieve saved progress if the visitor is logged in
    async function loadProgress() {

       const response = await fetch('/algorithms/progress', {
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


    // Retrieve saved practice attempts
    async function loadAttempts() {

        if (!isLoggedIn) return {};

        try {

           const response = await fetch('/algorithms/practice-sessions', {
                credentials: 'same-origin'
            });

            if (response.status === 401) {
                isLoggedIn = false;
                return {};
            }

            if (!response.ok) {
                throw new Error('Failed to retrieve practice attempts.');
            }

            const attempts = await response.json();

            const attemptsMap = {};

            attempts.forEach(attempt => {

                const id = String(attempt.algorithm_id);

                if (!attemptsMap[id]) {
                    attemptsMap[id] = [];
                }

                attemptsMap[id].push(attempt);

            });

            return attemptsMap;

        } catch (error) {

            console.error('Error loading practice attempts:', error);
            return {};

        }
    }


    // Display personal best and previous attempts
    function updateAttemptDisplay(row, algorithmId) {

        const attempts = savedAttempts.get(String(algorithmId)) || [];

        const bestElement = row.querySelector('.personal-best');
        const historyElement = row.querySelector('.attempt-history');

        if (attempts.length === 0) {

            bestElement.textContent = 'Personal Best: --';
            historyElement.textContent = 'No saved attempts yet.';

            return;
        }

        const sortedAttempts = [...attempts].sort(
            (a, b) => Number(a.elapsed_ms) - Number(b.elapsed_ms)
        );

        const bestTime = Number(sortedAttempts[0].elapsed_ms);

        bestElement.textContent =
            `Personal Best: ${formatTime(bestTime)}`;

        historyElement.textContent =
            'Previous Attempts: ' +
            sortedAttempts.map(attempt =>
                formatTime(Number(attempt.elapsed_ms))
            ).join(' · ');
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

    
    // Render the algorithms matching activeCategory
    function renderAlgorithms() {
        algList.innerHTML = '';

        const filteredAlgorithms = allAlgorithms.filter(
            algorithm => (algorithm.category_name || '').toUpperCase() === activeCategory
        );

        filteredAlgorithms.forEach(algorithm => {
            const row = document.createElement('div');
            row.className = 'alg-row';

            const savedStatus = progressMap[algorithm.algorithm_id] || 'unlearned';

            row.dataset.status = savedStatus;
            row.dataset.algorithmId = algorithm.algorithm_id;

            const isPLL = activeCategory === 'PLL';
            // swap the API link based on whether or not the PLL category is selected, with OLL, we could grey out all non-yellow colors, for PLL, the other colors matter
            const visualCubeScheme = isPLL ? 'yrbwog' : 'yddddd';
            
            const { forward, inverse } = getRotationAdjustments(algorithm.notation);

            const visualCubeCase = inverse
                ? `${algorithm.notation} ${inverse}`
                : algorithm.notation;

            const visualCubeURL =
                `https://visualcube.api.cubing.net/visualcube.php?fmt=svg&bg=t&cc=black&size=250&pzl=3&view=plan&sch=${visualCubeScheme}&case=${encodeURIComponent(visualCubeCase)}`;

            const setupAlg = forward ? `x2 ${forward}` : 'x2';

            const twistyStickering = isPLL
            ? 'experimental-stickering-mask-orbits="EDGES:DDDD----DDDD,CORNERS:DDDD----,CENTERS:DDDDD-"'
            : 'experimental-stickering-mask-orbits="EDGES:DDDDOOOODDDD,CORNERS:DDDDOOOO,CENTERS:DDDDD-"';

            // Initialize timer for this algorithm if not already tracked
            if (!timerStates.has(String(algorithm.algorithm_id))) {
                timerStates.set(String(algorithm.algorithm_id), {
                    elapsedMs: 0,
                    startedAt: null,
                    running: false,
                    stopped: false
                });
            }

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

                    <div class="algorithm-content">
                        <twisty-player
                            alg="${algorithm.notation}"
                            experimental-setup-alg="${setupAlg}"
                            experimental-setup-anchor="end"
                            ${twistyStickering}
                            hint-facelets="none"
                            background="none">
                        </twisty-player>

                        <div class="practice-timer">
                            <div class="timer-display">00:00.000</div>
                            <div class="timer-controls">
                                <button type="button" class="timer-start">Start</button>
                                <button type="button" class="timer-stop" disabled>Stop</button>
                                <button type="button" class="timer-save" disabled>Save</button>
                                <button type="button" class="timer-discard" disabled>Discard</button>
                            </div>
                            <div class="timer-records">
                                <div class="personal-best">Personal Best: --</div>
                                <div class="attempt-history">No saved attempts yet.</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="case-status">
                    <button class="status ${savedStatus}">
                        <span class="status-text">${LABELS[savedStatus]}</span>
                    </button>
                </div>
            `;

            algList.appendChild(row);
            updateAttemptDisplay(row, algorithm.algorithm_id);
        });

        if (filteredAlgorithms.length === 0) {
            algList.textContent = `No ${activeCategory} algorithms found.`;
        }

        applyFilter();
    }

    // Retrieve algorithms and optional user progress once on page load
    async function loadAlgorithms() {
        try {
            const algorithmResponse = await fetch('/algorithms');

            if (!algorithmResponse.ok) {
                throw new Error('Failed to retrieve algorithms.');
            }

            allAlgorithms = await algorithmResponse.json();
            progressMap = await loadProgress();

            const attemptsMap = await loadAttempts();
            Object.entries(attemptsMap).forEach(([id, attempts]) => {
                savedAttempts.set(id, attempts);
            });
            
            //the bulk of this function was moved into renderAlgorithms, to handle swapping between OLL and PLL categories
            renderAlgorithms();

        } catch (error) {
            console.error('Error loading algorithms:', error);
            algList.textContent = error.message;
        }
    }


    // Refresh the display of running timers
    setInterval(() => {

        timerStates.forEach((state, algorithmId) => {

            if (!state.running) return;

            const row = document.querySelector(
                `.alg-row[data-algorithm-id="${algorithmId}"]`
            );

            if (!row) return;

            const elapsed =
                state.elapsedMs + (performance.now() - state.startedAt);

            row.querySelector('.timer-display').textContent =
                formatTime(elapsed);

        });

    }, 30);


    // Handle timer controls
    algList.addEventListener('click', async (e) => {

        const startButton = e.target.closest('.timer-start');
        const stopButton = e.target.closest('.timer-stop');
        const saveButton = e.target.closest('.timer-save');
        const discardButton = e.target.closest('.timer-discard');

        if (!startButton && !stopButton && !saveButton && !discardButton) {
            return;
        }

        const row = e.target.closest('.alg-row');

        const algorithmId = row.dataset.algorithmId;

        const state = timerStates.get(String(algorithmId));

        const display = row.querySelector('.timer-display');

        const start = row.querySelector('.timer-start');
        const stop = row.querySelector('.timer-stop');
        const save = row.querySelector('.timer-save');
        const discard = row.querySelector('.timer-discard');


        // Start timing
        if (startButton) {

            if (state.running || state.stopped) return;

            state.startedAt = performance.now();
            state.running = true;

            start.disabled = true;
            stop.disabled = false;

        }


        // Stop timing
        if (stopButton) {

            if (!state.running) return;

            state.elapsedMs += performance.now() - state.startedAt;

            state.running = false;
            state.startedAt = null;
            state.stopped = true;

            display.textContent = formatTime(state.elapsedMs);

            stop.disabled = true;
            save.disabled = false;
            discard.disabled = false;

        }


        // Save completed attempt
        if (saveButton) {

            if (!state.stopped || !state.elapsedMs) return;

            if (!isLoggedIn) {

                alert('Please log in to save your practice attempts.');
                return;

            }

            save.disabled = true;

            try {

                const response = await fetch('/algorithms/practice-sessions', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        algorithm_id: Number(algorithmId),
                        elapsed_ms: Math.round(state.elapsedMs)
                    })
                });

                const result = await response.json();

                if (!response.ok) {

                    if (response.status === 401) {
                        isLoggedIn = false;
                    }

                    throw new Error(
                        result.error || 'Failed to save practice attempt.'
                    );

                }

                // Add the saved attempt to the history
                const id = String(algorithmId);

                if (!savedAttempts.has(id)) {
                    savedAttempts.set(id, []);
                }

                savedAttempts.get(id).push(result);

                updateAttemptDisplay(row, algorithmId);

                // Reset after successful save
                state.elapsedMs = 0;
                state.startedAt = null;
                state.running = false;
                state.stopped = false;

                display.textContent = '00:00.000';

                start.disabled = false;
                stop.disabled = true;
                save.disabled = true;
                discard.disabled = true;

                alert('Practice attempt saved!');

            } catch (error) {

                console.error('Error saving practice attempt:', error);
                alert(error.message);

                save.disabled = false;

            }

        }


        // Discard unsaved attempt
        if (discardButton) {

            if (state.running) return;

            state.elapsedMs = 0;
            state.startedAt = null;
            state.running = false;
            state.stopped = false;

            display.textContent = '00:00.000';

            start.disabled = false;
            stop.disabled = true;
            save.disabled = true;
            discard.disabled = true;

        }

    });


    // Change learning status for everyone; save only for logged-in users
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

            progressMap[algorithmId] = nextStatus;

            button.querySelector('.status-text').textContent =
                LABELS[nextStatus];

            applyFilter();

            return;
        }

        // Logged-in visitors save changes to PostgreSQL
        button.disabled = true;

        try {

            const response = await fetch('/algorithms/progress', {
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

            progressMap[algorithmId] = nextStatus;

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

    // category header buttons
    categoryLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            const selectedCategory = link.getAttribute('href').replace('#', '').toUpperCase();
            if (selectedCategory === activeCategory) return;

            categoryLinks.forEach(a => a.classList.remove('active'));
            link.classList.add('active');

            activeCategory = selectedCategory;
            renderAlgorithms();
        });
    });


    // Initial database load
    await loadAlgorithms();

    // Track any move that shifts the cube's center (x,y,M,r,l,E,S or any "wide" move), this is so we can correct the API display when an algorithm move's the center
    function getCenterRotation(move) {
        const clean = move.replace(/[()]/g, '');
        const match = clean.match(/^([xyzrludfbMES]|[RLUDFB]w)(['2]?)$/);
        if (!match) return null;

        const [, base, suffix] = match;
        const sameAxis = { x: 'x', r: 'x', Rw: 'x', y: 'y', u: 'y', Uw: 'y', z: 'z', f: 'z', Fw: 'z', S: 'z' };
        const oppAxis  = { l: 'x', Lw: 'x', M: 'x', d: 'y', Dw: 'y', E: 'y', b: 'z', Bw: 'z' };

        if (sameAxis[base]) return sameAxis[base] + suffix;
        if (oppAxis[base]) {
            const invSuffix = suffix === "'" ? '' : suffix === '' ? "'" : '2';
            return oppAxis[base] + invSuffix;
        }
        return null;
    }

    function invertRotation(move) {
        if (move.endsWith("'")) return move.slice(0, -1);
        if (move.endsWith('2')) return move;
        return move + "'";
    }

    function getRotationAdjustments(notation) {
        const rotations = notation.trim().split(/\s+/).map(getCenterRotation).filter(Boolean);
        return {
            forward: rotations.join(' '),
            inverse: [...rotations].reverse().map(invertRotation).join(' ')
        };
    }

});
