// firebase-config.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCrKEAewWppB2GUJHmDpZOrR_FHvO5vIzI",
  authDomain: "cloud-ce834.firebaseapp.com",
  projectId: "cloud-ce834",
  storageBucket: "cloud-ce834.firebasestorage.app",
  messagingSenderId: "849024492924",
  appId: "1:849024492924:web:38b18893a7527e5457b0f9"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getDatabase(app);

export { auth, db };