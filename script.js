// script.js
import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import {
  ref,
  onValue
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

let pulseChart;
const labels = [];
const pulseData = [];
const maxPoints = 20;

let lastUpdateTime = Date.now();
let lastPulse = null;

// ⏰ Live Clock
setInterval(() => {
  document.getElementById("clock").textContent =
    new Date().toLocaleTimeString();
}, 1000);

// ⏳ No Data Warning
setInterval(() => {
  if (Date.now() - lastUpdateTime > 5000) {
    document.getElementById("pulse").textContent = "--";
    document.getElementById("pulse-alert").textContent =
      "⚠ No live data from device";
    document.getElementById("pulse-alert").style.color = "gray";
  }
}, 5000);

// 🔐 Login
window.login = function () {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  signInWithEmailAndPassword(auth, email, password)
    .then(() => {
      document.getElementById("loginSection").style.display = "none";
      document.getElementById("dashboardSection").style.display = "block";
      startChart();
      readLiveData();
    })
    .catch((err) => {
      alert("Login Failed: " + err.message);
    });
};

// 📊 Pulse Chart
function startChart() {
  const ctx = document.getElementById("pulseChart").getContext("2d");

  pulseChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Pulse (BPM)",
        data: pulseData,
        borderColor: "red",
        tension: 0.3,
        fill: false,
        pointRadius: 0
      }]
    },
    options: {
      responsive: true,
      animation: false,
      scales: {
        y: {
          min: 30,
          max: 200
        }
      }
    }
  });
}

// 📥 Firebase Pulse Listener
function readLiveData() {
  const sensorRef = ref(db, "sensorData");

  onValue(sensorRef, (snapshot) => {
    const data = snapshot.val();
    const pulse = Number(data?.pulse) || 0;
    const now = new Date().toLocaleTimeString();

    if (pulse < 30 || pulse > 200) return;
    if (pulse === lastPulse) return;

    lastPulse = pulse;
    lastUpdateTime = Date.now();

    document.getElementById("pulse").textContent = pulse;

    // Alerts
    const alertBox = document.getElementById("pulse-alert");
    if (pulse < 60) {
      alertBox.textContent = `⚠ Low pulse detected: ${pulse} BPM`;
      alertBox.style.color = "orange";
    } else if (pulse > 100) {
      alertBox.textContent = `⚠ High pulse detected: ${pulse} BPM`;
      alertBox.style.color = "red";
    } else {
      alertBox.textContent = "";
    }

    // Chart update
    if (labels.length >= maxPoints) {
      labels.shift();
      pulseData.shift();
    }

    labels.push(now);
    pulseData.push(pulse);
    pulseChart.update();
  });
}

// 📤 Export CSV
window.exportCSV = function () {
  let csv = "Time,Pulse(BPM)\n";
  for (let i = 0; i < labels.length; i++) {
    csv += `${labels[i]},${pulseData[i]}\n`;
  }

  const blob = new Blob([csv], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "pulse_data.csv";
  link.click();
};