/* FIREBASE IMPORT */
import { auth, db } from "./firebase-config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { ref, onValue, set, get } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

/* GLOBAL */
let bpmText, statusText, stabilityText, alertText, alarm, timestampText;
let chart;

let currentStatus = "";
let lastAlertTime = 0;
let lastPPGTime = Date.now();

/* SESSION FILTER */
let sessionStartTime = Date.now();

/* GRAPH INIT */
document.addEventListener("DOMContentLoaded", () => {

  bpmText = document.getElementById("bpm");
  statusText = document.getElementById("status");
  stabilityText = document.getElementById("stability");
  alertText = document.getElementById("pulse-alert");
  alarm = document.getElementById("alarm");
  timestampText = document.getElementById("timestamp");

  const ctx = document.getElementById("ppgChart").getContext("2d");

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        data: [],
        borderColor: "lime",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.3,
        fill: false
      }]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: { display: false }
        },
        y: {
          min: 300,
          max: 800
        }
      }
    }
  });
});

/* LOGIN */
window.login = function () {

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  signInWithEmailAndPassword(auth, email, password)
    .then(() => {
      document.getElementById("loginPage").style.display = "none";
      document.getElementById("dashboard").style.display = "block";
      startMonitoring();
    })
    .catch(e => alert(e.message));
};

/* MONITORING */
function startMonitoring() {

  const bpmRef = ref(db, "sensor/bpm");
  const ppgRef = ref(db, "sensor/ppg");

  /* BPM */
  onValue(bpmRef, snap => {
    const bpm = snap.val();
    if (bpm) updateBPM(bpm);
  });

  /* PPG (REAL DATA) */
  onValue(ppgRef, snap => {
    const ppg = snap.val();
    if (ppg !== null) {
      lastPPGTime = Date.now();
      updateWave(ppg);
    }
  });

  /* CONNECTION CHECK */
  setInterval(() => {
    if (Date.now() - lastPPGTime > 6000) {
      bpmText.innerText = "--";
      statusText.innerText = "No Signal";
      stabilityText.innerText = "Disconnected";
      timestampText.innerText = "--";

      if (alertText) alertText.innerText = "⚠ Sensor not connected";
    }
  }, 2000);
}

/* WAVEFORM */
function updateWave(ppgValue) {

  const now = new Date();
  const timeLabel = now.toLocaleTimeString();

  chart.data.labels.push(timeLabel);
  chart.data.datasets[0].data.push(ppgValue);

  /* LENGTHY GRAPH (300 points) */
  if (chart.data.labels.length > 300) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }

  chart.update("none");
}

/* ALERT LOG */
function logAlert(bpm, status) {

  const now = Date.now();

  if (now - lastAlertTime < 15000) return;

  lastAlertTime = now;

  const d = new Date();
  const date = d.toISOString().split("T")[0];

  set(ref(db, "alerts/" + date + "/" + now), {
    bpm: bpm,
    status: status,
    full: d.toLocaleString(),
    timestamp: now
  });
}

/* BPM LOGIC */
function updateBPM(bpm) {

  const now = new Date();
  const timeString = now.toLocaleTimeString();

  bpmText.innerText = bpm;
  timestampText.innerText = timeString;

  let status = "Normal";

  if (bpm < 60) status = "Bradycardia";
  else if (bpm > 100) status = "Tachycardia";

  statusText.innerText = status;
  stabilityText.innerText = status === "Normal" ? "Stable" : "Unstable";

  if (status !== currentStatus && status !== "Normal") {
    alarm.play().catch(() => {});
    logAlert(bpm, status);
  }

  currentStatus = status;
}

/* PDF EXPORT */
window.exportSummaryPDF = async function () {

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  let y = 10;
  doc.text("Health Alert Report", 10, y);
  y += 10;

  const snap = await get(ref(db, "alerts"));

  if (!snap.exists()) {
    doc.text("No alerts", 10, y);
    doc.save("Health_Report.pdf");
    return;
  }

  const data = snap.val();
  let found = false;

  Object.values(data).forEach(day => {
    Object.values(day).forEach(alert => {

      if (!alert.timestamp || alert.timestamp < sessionStartTime) return;

      if (alert.status !== "Normal") {

        found = true;

        doc.text(
          `${alert.full} | ${alert.status} | BPM: ${alert.bpm}`,
          10, y
        );

        y += 8;

        if (y > 280) {
          doc.addPage();
          y = 10;
        }
      }
    });
  });

  if (!found) {
    doc.text("No abnormal alerts in this session", 10, y);
  }

  doc.save("Health_Report.pdf");
};