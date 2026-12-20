const admin = require('firebase-admin');

if (!admin.apps.length) {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } else if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  } else {
    // Local fallback (make sure serviceAccountKey.json is in .gitignore!)
    const serviceAccount = require('../serviceAccountKey.json');
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
}

const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

const COLLECTION = process.env.FIREBASE_COLLECTION || 'applications';

async function getAllApplications() {
  const snapshot = await db.collection(COLLECTION).get();
  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // Sort newest first
  return items.sort((a, b) => {
    const tA = new Date(a.appliedAt || a.createdAt || 0).getTime();
    const tB = new Date(b.appliedAt || b.createdAt || 0).getTime();
    return tB - tA;
  });
}

async function createApplication(data) {
  const now = new Date().toISOString();
  const id = String(data.id || Date.now());

  const item = {
    ...data,
    id,
    status: data.status || 'Applied',
    appliedDate: data.appliedDate || now.slice(0, 10),
    createdAt: data.createdAt || now,
    updatedAt: now,
  };

  await db.collection(COLLECTION).doc(id).set(item);
  return item;
}

async function updateApplicationById(id, updates) {
  const keyId = String(id);
  const docRef = db.collection(COLLECTION).doc(keyId);
  const snap = await docRef.get();

  if (!snap.exists) return null;

  const updated = {
    ...snap.data(),
    ...updates,
    id: keyId,
    updatedAt: new Date().toISOString(),
  };

  await docRef.set(updated, { merge: true });
  return updated;
}

async function removeApplicationById(id) {
  await db.collection(COLLECTION).doc(String(id)).delete();
}

module.exports = {
  getAllApplications,
  createApplication,
  updateApplicationById,
  removeApplicationById,
};