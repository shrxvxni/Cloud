/* FIREBASE IMPORT */
import { auth, db } from "./firebase-config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { ref, onValue, set } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

/* GLOBAL VARIABLES */
let bpmText, statusText, stabilityText, alertText, alarm;
let chart;
let currentStatus = "Normal";

/* 🔥 SMOOTHING BUFFER */
let smoothBuffer = [];

/* 🔥 LAST DATA TIME (for connection check) */
let lastUpdateTime = Date.now();

/* WAIT FOR PAGE LOAD */
document.addEventListener("DOMContentLoaded", () => {
  bpmText = document.getElementById("bpm");
  statusText = document.getElementById("status");
  stabilityText = document.getElementById("stability");
  alertText = document.getElementById("pulse-alert");
  alarm = document.getElementById("alarm");

  const ctx = document.getElementById("ppgChart").getContext("2d");

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: "PPG Signal",
        data: [],
        borderColor: "lime",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4
      }]
    },
    options: {
      animation: false,
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { display: false },
        y: { min: 200, max: 800 }
      }
    }
  });
});

/* LOGIN */
window.login = function () {
  let email = document.getElementById("email").value;
  let password = document.getElementById("password").value;

  signInWithEmailAndPassword(auth, email, password)
    .then(() => {
      document.getElementById("loginPage").style.display = "none";
      document.getElementById("dashboard").style.display = "block";

      startClock();
      startMonitoring();
      loadTodaySummary();
    })
    .catch((error) => {
      document.getElementById("loginError").innerText = error.message;
    });
};

/* LIVE CLOCK */
function startClock() {
  setInterval(() => {
    let now = new Date();
    document.getElementById("timestamp").innerText = now.toLocaleString();
  }, 1000);
}

/* START MONITORING */
function startMonitoring() {
  const bpmRef = ref(db, "sensor/bpm");
  const ppgRef = ref(db, "sensor/ppg");

  onValue(bpmRef, (snapshot) => {
    let bpm = snapshot.val();
    if (bpm != null) {
      lastUpdateTime = Date.now();
      updateBPM(bpm);
    }
  });

  onValue(ppgRef, (snapshot) => {
    let ppg = snapshot.val();
    if (ppg != null) {
      lastUpdateTime = Date.now();
      updateWave(ppg);
    }
  });

  // 🔥 NO SIGNAL DETECTION
  setInterval(() => {
    if (Date.now() - lastUpdateTime > 5000) {
      bpmText.innerText = "--";
      statusText.innerText = "No Signal";
      stabilityText.innerText = "Disconnected";
      alertText.innerText = "⚠ Sensor not connected";
    }
  }, 2000);
}

/* 🔥 SMOOTH WAVEFORM */
function updateWave(ppg) {
  if (!chart) return;

  // Moving average smoothing
  smoothBuffer.push(ppg);
  if (smoothBuffer.length > 5) smoothBuffer.shift();
  let avg = smoothBuffer.reduce((a, b) => a + b, 0) / smoothBuffer.length;

  // Sliding window
  chart.data.labels.push(chart.data.labels.length);
  chart.data.datasets[0].data.push(avg);

  if (chart.data.labels.length > 300) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }

  chart.update("none"); // smoother scrolling
}

/* 🔥 LOG ONLY VALID ABNORMAL EVENTS */
function logAbnormalEvent(bpm, status) {
  if (bpm === 0 || bpm === null || bpm === undefined) return; // ❌ prevent fake logs

  let now = new Date();
  let date = now.toISOString().split("T")[0];
  let time = now.toLocaleTimeString();

  let eventRef = ref(db, "alerts/" + date + "/" + Date.now());

  set(eventRef, {
    bpm: bpm,
    status: status,
    time: time,
    fullTimestamp: now.toLocaleString()
  });
}

/* UPDATE BPM + STATUS */
function updateBPM(bpm) {
  // ❌ Ignore invalid BPM values
  if (bpm === 0 || bpm === null || bpm === undefined) {
    bpmText.innerText = "--";
    statusText.innerText = "No Signal";
    stabilityText.innerText = "Disconnected";
    alertText.innerText = "⚠ Sensor not connected";
    return;
  }

  bpmText.innerText = bpm;

  let status = "Normal";
  let stability = "Stable";

  if (bpm < 60) {
    status = "Bradycardia";
    stability = "Unstable";
    alertText.innerText = "⚠ Low BPM Alert";
    alarm.play();
    logAbnormalEvent(bpm, status);
  }
  else if (bpm > 100) {
    status = "Tachycardia";
    stability = "Unstable";
    alertText.innerText = "⚠ High BPM Alert";
    alarm.play();
    logAbnormalEvent(bpm, status);
  }
  else {
    alertText.innerText = "PPG Stable";
  }

  currentStatus = status;
  statusText.innerText = status;
  stabilityText.innerText = stability;
}

/* 🔥 LOAD ALERT HISTORY */
function loadTodaySummary() {
  let today = new Date().toISOString().split("T")[0];
  const alertRef = ref(db, "alerts/" + today);

  onValue(alertRef, (snapshot) => {
    const summary = document.getElementById("hourlySummary");
    summary.innerHTML = "";

    snapshot.forEach((child) => {
      let data = child.val();
      let li = document.createElement("li");
      li.innerText = data.time + " - " + data.status + " (BPM " + data.bpm + ")";
      summary.appendChild(li);
    });
  });
}

/* EXPORT PDF */
window.exportSummaryPDF = function () {
  const { jsPDF } = window.jspdf;
  let doc = new jsPDF();
  let today = new Date().toISOString().split("T")[0];

  doc.setFontSize(16);
  doc.text("Health Alert Report", 20, 20);

  doc.setFontSize(12);
  doc.text("Date : " + today, 20, 35);
  doc.text("Time      Condition      BPM", 20, 55);
  doc.text("---------------------------------------", 20, 60);

  const summaryList = document.querySelectorAll("#hourlySummary li");
  let y = 75;

  summaryList.forEach(item => {
    doc.text(item.innerText, 20, y);
    y += 10;
  });

  doc.save("Health_Alert_Report.pdf");
};