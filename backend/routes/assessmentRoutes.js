const express = require('express');
const router = express.Router();
const { saveAssessment, getAllAssessments } = require('../controllers/assessmentController');

// Map endpoints to controller methods
router.post('/', saveAssessment);
router.get('/', getAllAssessments);

module.exports = router;
