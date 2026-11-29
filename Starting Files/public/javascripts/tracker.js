document.addEventListener('DOMContentLoaded', () => {
    const STATES = ['unlearned', 'learning', 'memorized'];
    const LABELS = {
        unlearned: 'Unlearned',
        learning: 'Learning',
        memorized: 'Memorized'
    };

    const algList = document.getElementById('algList');
    const filterButtons = document.querySelectorAll('.filter-btn');

    // cycles the status when clicking a status button
    algList.addEventListener('click', (e) => {
        const button = e.target.closest('.status');
        if (!button) return;

        const row = button.closest('.alg-row');
        //this is just passed through the html tag for now via "data-status = status"
        const currentStatus = row.dataset.status;
        //finds and gets the next status
        const nextIndex = (STATES.indexOf(currentStatus) + 1) % STATES.length;
        const nextStatus = STATES[nextIndex];

        // updates the html tag's status (for now)
        row.dataset.status = nextStatus;
        // changes the css class of the button (for changing the color)
        button.className = `status ${nextStatus}`;
        // updates the text inside the button to match the new status
        button.querySelector('.status-text').textContent = LABELS[nextStatus];

        // removes the row from the current filter display if it should no longer be displayed in that filter
        // (provides the illusion of a constantly refreshing filter or something lol)
        const activeFilter = document.querySelector('.filter-btn.active').dataset.filter;
        if (activeFilter !== 'all' && nextStatus !== activeFilter) {
            row.style.display = 'none';
        }

        // TODO: Hook this up to postgres database
    });

    // filter
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter;
            const rows = document.querySelectorAll('.alg-row');

            rows.forEach(row => {
                if (filter === 'all' || row.dataset.status === filter) {
                    row.style.display = 'grid';
                } else {
                    row.style.display = 'none';
                }
            });
        });
    });
});