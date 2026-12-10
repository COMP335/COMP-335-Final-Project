
var express = require('express');
var router = express.Router();
var path = require('path');

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Express' });
});

router.get('/scrambled', function(req, res, next) {
  res.sendFile(path.join(__dirname, '..', 'public', 'scrambled.html'));
});



module.exports = router;
