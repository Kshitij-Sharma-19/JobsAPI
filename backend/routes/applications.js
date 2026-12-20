const express = require('express');
const router = express.Router();
const { db } = require('../db/firebase.js');

const COLLECTION = 'applications';

const JOBSPY_URL =
  process.env.JOBSPY_SERVICE_URL |
  process.env.JOBSPY_API_URL ||
  'http://localhost:8000';

// GET all
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection(COLLECTION).get();
    const apps = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => {
        const tA = new Date(a.createdAt || a.appliedAt || a.appliedDate || 0).getTime();
        const tB = new Date(b.createdAt || b.appliedAt || b.appliedDate || 0).getTime();
        return tB - tA;
      });

    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch applications' });
  }
});

// POST add
router.post('/', async (req, res) => {
  try {
    const { company, jobTitle, location, status, appliedDate, notes } = req.body;
    if (!company || !jobTitle) {
      return res.status(400).json({ error: 'company and jobTitle required' });
    }

    const id = String(Date.now());
    const newApp = {
      id,
      company,
      jobTitle,
      location: location || '',
      status: status || 'Applied',
      appliedDate: appliedDate || new Date().toISOString().split('T')[0],
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };

    await db.collection(COLLECTION).doc(id).set(newApp);
    res.status(201).json(newApp);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to add application' });
  }
});

// PUT update status / fields
router.put('/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: 'Not found' });
    }

    const updated = {
      ...snap.data(),
      ...req.body,
      id,
      updatedAt: new Date().toISOString(),
    };

    await docRef.set(updated, { merge: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update application' });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    await db.collection(COLLECTION).doc(id).delete();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete application' });
  }
});

module.exports = router;