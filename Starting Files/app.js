
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

// Load environment variables
var env = require('dotenv').config();

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var algorithmsRouter = require('./routes/algorithms');
var progressRouter = require('./routes/progress');
var practiceSessionsRouter = require('./routes/practice-sessions');

var app = express();

// Session middleware
var session = require('express-session');

// PostgreSQL connection
const Client = require('pg').Client;

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

client.connect();

// Make the database connection available to other routes
app.locals.db = client;


// Password encryption
var bcrypt = require('bcryptjs');

// Authentication middleware
var passport = require('passport');
var LocalStrategy = require('passport-local').Strategy;

passport.use(new LocalStrategy({
    usernameField: 'username',
    passwordField: 'password'
  },
  function(username, password, done) {
    client.query(
      'SELECT * FROM users WHERE username = $1',
      [username],
      function(err, result) {

        if (err) {
          console.log("SQL error");
          return done(null, false, { message: 'sql error' });
        }

        if (result.rows.length > 0) {
          let matched = bcrypt.compareSync(
            password,
            result.rows[0].password_hash
          );

          if (matched) {
            console.log("Successful login, ", result.rows[0]);
            return done(null, result.rows[0]);
          }
        }

        console.log("Bad username or password");

        return done(null, false, {
          message: 'Bad username or password'
        });
      }
    );
  }
));


// Store user information into session
passport.serializeUser(function(user, done) {
  return done(null, user);
});

// Get user information out of session
passport.deserializeUser(function(id, done) {
  return done(null, id);
});


// Configure session
app.use(session({
  secret: 'WebDev',
  resave: false,
  saveUninitialized: true,
}));

app.use(passport.initialize());
app.use(passport.session());


// Application middleware
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));


// Register routers
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/algorithms', algorithmsRouter);
app.use('/algorithms', progressRouter);
app.use('/algorithms', practiceSessionsRouter);


module.exports = app;
