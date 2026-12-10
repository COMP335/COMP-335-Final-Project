
var express = require('express');
var router = express.Router();

// Save a completed practice attempt
router.post('/practice-sessions', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in to save attempts'
        });
    }

    const client = req.app.locals.db;
    const { algorithm_id, elapsed_ms } = req.body;

    if (
        !Number.isInteger(Number(algorithm_id)) ||
        Number(algorithm_id) <= 0 ||
        !Number.isInteger(Number(elapsed_ms)) ||
        Number(elapsed_ms) <= 0
    ) {
        return res.status(400).json({
            error: 'Invalid algorithm ID or elapsed time'
        });
    }

    try {
        const result = await client.query(
            `INSERT INTO practice_sessions
                (user_id, algorithm_id, elapsed_ms)
             VALUES ($1, $2, $3)
             RETURNING session_id, algorithm_id, elapsed_ms, completed_at`,
            [req.user.user_id, algorithm_id, elapsed_ms]
        );

        res.status(201).json(result.rows[0]);

    } catch (error) {
        console.error('Error saving practice attempt:', error);
        res.status(500).json({
            error: 'Failed to save practice attempt'
        });
    }
});


// Retrieve the logged-in user's saved practice attempts
router.get('/practice-sessions', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

    const client = req.app.locals.db;

    try {
        const result = await client.query(
            `SELECT
                session_id,
                algorithm_id,
                elapsed_ms,
                completed_at
             FROM practice_sessions
             WHERE user_id = $1
             ORDER BY algorithm_id, elapsed_ms ASC`,
            [req.user.user_id]
        );

        res.json(result.rows);

    } catch (error) {
        console.error('Error retrieving practice attempts:', error);
        res.status(500).json({
            error: 'Failed to retrieve practice attempts'
        });
    }
});

module.exports = router;
