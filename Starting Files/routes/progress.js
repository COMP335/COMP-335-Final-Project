
var express = require('express');
var router = express.Router();

// Retrieve the logged-in user's algorithm progress
router.get('/progress', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

    const client = req.app.locals.db;

    try {
        const result = await client.query(
            `SELECT algorithm_id, status
             FROM user_algorithm_progress
             WHERE user_id = $1`,
            [req.user.user_id]
        );

        res.json(result.rows);

    } catch (error) {
        console.error('Error retrieving progress:', error);
        res.status(500).json({
            error: 'Failed to retrieve progress'
        });
    }
});


// Save or update the logged-in user's algorithm progress
router.post('/progress', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

    const client = req.app.locals.db;
    const { algorithm_id, status } = req.body;

    const validStatuses = [
        'unlearned',
        'learning',
        'memorized'
    ];

    if (
        !Number.isInteger(Number(algorithm_id)) ||
        Number(algorithm_id) <= 0 ||
        !validStatuses.includes(status)
    ) {
        return res.status(400).json({
            error: 'Invalid algorithm ID or status'
        });
    }

    try {
        await client.query(
            `INSERT INTO user_algorithm_progress
                (user_id, algorithm_id, status)
             VALUES ($1, $2, $3)
             ON CONFLICT (user_id, algorithm_id)
             DO UPDATE SET
                status = EXCLUDED.status,
                status_updated_at = CURRENT_TIMESTAMP`,
            [req.user.user_id, algorithm_id, status]
        );

        res.json({ success: true });

    } catch (error) {
        console.error('Error saving progress:', error);
        res.status(500).json({
            error: 'Failed to save progress'
        });
    }
});

module.exports = router;
