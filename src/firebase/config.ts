/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

// Direct credentials extracted from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyDzLV52DK-hgWKA3U7gpexuaf3wE_PssHI",
  authDomain: "universal-sandbox-pdckx.firebaseapp.com",
  projectId: "universal-sandbox-pdckx",
  storageBucket: "universal-sandbox-pdckx.firebasestorage.app",
  messagingSenderId: "805928577862",
  appId: "1:805928577862:web:7133943f8db2fd0c5c9347"
};

const databaseId = "ai-studio-a0efd3e9-54fa-4973-90fa-8c1e5d30553b";

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific databaseId partition
const db = getFirestore(app, databaseId);

const auth = getAuth(app);
const storage = getStorage(app);

export { app, db, auth, storage };
