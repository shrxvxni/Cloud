// firebase-config.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDULS3tEWTjw5dBcZftUqJ3cnt6lFX7FGA",
  authDomain: "cloud-monitoring-system-d513d.firebaseapp.com",
  databaseURL: "https://cloud-monitoring-system-d513d-default-rtdb.firebaseio.com",
  projectId: "cloud-monitoring-system-d513d",
  storageBucket: "cloud-monitoring-system-d513d.appspot.com",
  messagingSenderId: "609225217720",
  appId: "1:609225217720:web:31e8a1f6e098229db4c64d"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getDatabase(app);

export { auth, db };