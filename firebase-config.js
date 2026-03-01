// firebase-config.js

// Firebase core
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";

// Firebase services you use
import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCSJoXurbQSGyPhMYI4qL7VmuiQ_5sLQAA",
  authDomain: "iot-health-monitoring-sy-ed011.firebaseapp.com",
  databaseURL: "https://iot-health-monitoring-sy-ed011-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "iot-health-monitoring-sy-ed011",
  storageBucket: "iot-health-monitoring-sy-ed011.firebasestorage.app",
  messagingSenderId: "430526451837",
  appId: "1:430526451837:web:f7c4b5ded1d18b2f396114"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const auth = getAuth(app);
const db = getDatabase(app);

// Export so script.js can use them
export { auth, db };