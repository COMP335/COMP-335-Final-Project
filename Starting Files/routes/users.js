
var express = require('express');
var router = express.Router();

/*
router.get('/', function(req, res, next) {
  res.send('respond with a resource');
});
*/

// Database connection
var path = require('path');
const Client = require('pg').Client;

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

client.connect();

var passport = require('passport');
var bcrypt = require('bcryptjs');

// Logout
router.get('/logout', function(req, res, next) {
  req.logout(function(err) {
    if (err) {
      console.log("unable to logout:", err);
      return next(err);
    }

    res.redirect('/scrambled');
  });
});

// Check if user is logged in
function loggedIn(req, res, next) {
  if (req.user) {
    next();
  } else {
    res.redirect('/users/login');
  }
}

// Profile page
router.get('/profile', loggedIn, function(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'profile.html'));
});

// Check if user is NOT logged in
function notLoggedIn(req, res, next) {
  if (!req.user) {
    next();
  } else {
    res.redirect('/scrambled');
  }
}

// Login page
router.get('/login', notLoggedIn, function(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

// Login authentication
router.post('/login',
  passport.authenticate('local', {
    failureRedirect: '/users/login?message=Incorrect+credentials'
  }),
  function(req, res, next) {
    res.redirect('/scrambled');
  }
);

// Signup page
router.get('/signup', function(req, res) {
  if (req.user) {
    return res.redirect('/scrambled');
  }

  res.sendFile(path.join(__dirname, '..', 'public', 'signup.html'));
});

// Create user
function createUser(req, res, next) {
  var salt = bcrypt.genSaltSync(10);
  var password = bcrypt.hashSync(req.body.password, salt);

  client.query(
    'INSERT INTO users (username, password_hash, fullname, prefer) VALUES($1, $2, $3, $4)',
    [req.body.username, password, req.body.fullname, req.body.prefer],
    function(err, result) {
      if (err) {
        console.log("unable to query INSERT");
        return next(err);
      }

      console.log("User created successfully");
      res.redirect('/users/login?message=We+created+your+account+successfully!');
    }
  );
}

// Signup
router.post('/signup', function(req, res, next) {
  client.query(
    'SELECT * FROM users WHERE username=$1',
    [req.body.username],
    function(err, result) {
      if (err) {
        console.log("sql error");
        return next(err);
      }

      else if (result.rows.length > 0) {
        console.log("user exists");
        res.redirect('/users/signup?error=User+exists');
      }

      else {
        console.log("no user with that name");
        createUser(req, res, next);
      }
    }
  );
});

// Get current logged-in user
router.get('/current-user', function(req, res) {
  if (req.user) {
    res.json({
      loggedIn: true,
      username: req.user.username
    });
  } else {
    res.json({
      loggedIn: false
    });
  }
});

module.exports = router;
