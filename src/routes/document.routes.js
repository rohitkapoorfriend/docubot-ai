const express = require('express');
const { auth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const documentService = require('../services/document.service');
const router = express.Router();

router.use(auth);

router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
    const doc = await documentService.processUpload(req.user._id, req.file);
    res.status(202).json({ success: true, message: 'Document processing started', data: { id: doc._id, fileName: doc.fileName, status: 'processing' } });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const docs = await documentService.list(req.user._id);
    res.json({ success: true, data: docs });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await documentService.getById(req.user._id, req.params.id);
    if (!doc) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: doc });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await documentService.delete(req.user._id, req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { next(error); }
});

module.exports = router;
