// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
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