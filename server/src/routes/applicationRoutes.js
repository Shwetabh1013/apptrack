const express = require('express');
const ctrl = require('../controllers/applicationController');
const { idParam, createRules, updateRules, listRules } = require('../validators/applicationValidators');
const validate = require('../middleware/validate');

const router = express.Router();

// Each route: validation rules -> validate (400 on failure) -> controller.
// "/stats" is declared before "/:id" so "stats" isn't treated as an id.
router.get('/', listRules, validate, ctrl.listApplications);
router.get('/stats', ctrl.getStats);
router.get('/:id', idParam, validate, ctrl.getApplication);
router.post('/', createRules, validate, ctrl.createApplication);
router.patch('/:id', updateRules, validate, ctrl.updateApplication);
router.delete('/:id', idParam, validate, ctrl.deleteApplication);

module.exports = router;
