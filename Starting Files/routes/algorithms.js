
var express = require('express');
var router = express.Router();

// Retrieve all algorithms
router.get('/', async (req, res) => {
    const client = req.app.locals.db;

    try {
        const result = await client.query(`
            SELECT
                a.algorithm_id,
                a.name,
                a.notation,
                a.difficulty,
                c.category_name
            FROM algorithms a
            LEFT JOIN categories c
                ON a.category_id = c.category_id
            ORDER BY a.category_id NULLS LAST, a.name;
        `);

        res.json(result.rows);

    } catch (error) {
        console.error('Error retrieving algorithms:', error);
        res.status(500).json({
            error: 'Failed to retrieve algorithms'
        });
    }
});

module.exports = router;
