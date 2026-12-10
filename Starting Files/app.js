var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

// add this line before var indexRouter = require('./routes/index');
// If not, you MAY have an errpr: password is not a string
var env = require('dotenv').config();

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');

var app = express();

// Must be after the line app = express();
var session = require('express-session'); // to use session

const Client = require('pg').Client;
// create an instance from Client
const client = new Client({
  connectionString: process.env.DATABASE_URL
});
client.connect(); //connect to database


// javascript password encryption (https://www.npmjs.com/package/bcryptjs)
var bcrypt = require('bcryptjs');
//  authentication middleware
var passport = require('passport');
// authentication locally (not using passport-google, passport-twitter, passport-github...)
var LocalStrategy = require('passport-local').Strategy;

passport.use(new LocalStrategy({
  usernameField: 'username', // form field name
  passwordField: 'password'
  },
  function(username, password, done) {
  client.query('SELECT * FROM users WHERE username = $1', [username], function(err, result) {
    if (err) {
      console.log("SQL error"); //next(err);
      return done(null,false, {message: 'sql error'});
    }
    if (result.rows.length > 0) {
      let matched = bcrypt.compareSync(password, result.rows[0].password_hash);
       if (matched) {
        console.log("Successful login, ", result.rows[0]);
        return done(null, result.rows[0]);
      }
    }
    console.log("Bad username or password");
    // returning to passport
    // message is passport key
    return done(null, false, {message: 'Bad username or password'});
  });
})
);

// Store user information into session
passport.serializeUser(function(user, done) {
  //return done(null, user.id);
  return done(null, user);
});

// Get user information out of session
passport.deserializeUser(function(id, done) {
  return done(null, id);
});

// Use the session middleware
// configure session object to handle cookie
// secret: 'webDev' This is the secret used to sign the session ID cookie.
// It should be a long, randomly-generated string to ensure security.
app.use(session({
  secret: 'WebDev',
  resave:false,
  saveUninitialized: true,
}));

app.use(passport.initialize());
app.use(passport.session());
// new stuff ends here




app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);

// Retrieve algorithms from PSQL
app.get('/api/algorithms', async (req, res) => {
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


// Retrieve the logged-in user's algorithm progress
app.get('/api/progress', async (req, res) => {

    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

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
app.post('/api/progress', async (req, res) => {

    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

    const { algorithm_id, status } = req.body;

    const validStatuses = [
        'unlearned',
        'learning',
        'memorized'
    ];

    if (!algorithm_id || !validStatuses.includes(status)) {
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


// Save a completed practice attempt
app.post('/api/practice-sessions', async (req, res) => {

    // Require login to save an attempt
    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in to save attempts'
        });
    }

    const { algorithm_id, elapsed_ms } = req.body;

    // Validate the submitted attempt
    if (
        !Number.isInteger(Number(algorithm_id)) ||
        Number(algorithm_id) <= 0 ||
        !Number.isInteger(elapsed_ms) ||
        elapsed_ms <= 0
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
app.get('/api/practice-sessions', async (req, res) => {

    if (!req.user) {
        return res.status(401).json({
            error: 'You must be logged in'
        });
    }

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

module.exports = app;