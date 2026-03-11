/* FIREBASE IMPORT */
import { auth, db } from "./firebase-config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { ref, onValue, set } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

/* GLOBAL VARIABLES */
let bpmText, statusText, stabilityText, alertText, alarm;
let chart;
let currentStatus = "Normal";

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
        borderColor: "green",
        borderWidth: 2,
        pointRadius: 0
      }]
    },
    options: {
      animation: false,
      responsive: true,
      scales: {
        y: {
          min: 0,
          max: 1023
        }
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

    if (bpm != null) updateBPM(bpm);

  });

  onValue(ppgRef, (snapshot) => {

    let ppg = snapshot.val();

    if (ppg != null) updateWave(ppg);

  });

  setInterval(saveHourlyReport, 3600000);

}

/* UPDATE WAVEFORM */
function updateWave(ppg) {

  if (!chart) return;

  chart.data.labels.push("");
  chart.data.datasets[0].data.push(ppg);

  if (chart.data.labels.length > 80) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }

  chart.update();

}

/* UPDATE BPM + STATUS */
function updateBPM(bpm) {

  bpmText.innerText = bpm;

  let status = "Normal";
  let stability = "Stable";

  if (bpm < 60) {

    status = "Bradycardia";
    stability = "Unstable";

    alertText.innerText = "⚠ Low BPM Alert";
    alarm.play();

  }
  else if (bpm > 100) {

    status = "Tachycardia";
    stability = "Unstable";

    alertText.innerText = "⚠ High BPM Alert";
    alarm.play();

  }
  else {

    alertText.innerText = "PPG Stable";

  }

  currentStatus = status;

  statusText.innerText = status;
  stabilityText.innerText = stability;

}

/* SAVE HOURLY REPORT */
function saveHourlyReport() {

  let now = new Date();
  let date = now.toISOString().split("T")[0];
  let hour = now.getHours();

  set(ref(db, "reports/" + date + "/" + hour), {

    bpm: bpmText.innerText,
    status: currentStatus,
    timestamp: now.toLocaleString()

  });

}

/* LOAD TODAY SUMMARY */
function loadTodaySummary() {

  let today = new Date().toISOString().split("T")[0];

  const reportRef = ref(db, "reports/" + today);

  onValue(reportRef, (snapshot) => {

    const summary = document.getElementById("hourlySummary");
    summary.innerHTML = "";

    snapshot.forEach((child) => {

      let data = child.val();

      let li = document.createElement("li");

      li.innerText =
        child.key +
        ":00 - " +
        data.status +
        " (BPM " +
        data.bpm +
        ")";

      summary.appendChild(li);

    });

  });

}

/* EXPORT PDF REPORT */
window.exportSummaryPDF = function () {

  const { jsPDF } = window.jspdf;

  let doc = new jsPDF();

  let today = new Date().toISOString().split("T")[0];

  doc.setFontSize(16);
  doc.text("Cloud Health Monitoring Dashboard", 20, 20);

  doc.setFontSize(12);
  doc.text("Date : " + today, 20, 35);

  doc.text("Hour      BPM      Health Condition", 20, 55);
  doc.text("---------------------------------------", 20, 60);

  const summaryList = document.querySelectorAll("#hourlySummary li");

  let y = 75;

  summaryList.forEach(item => {

    doc.text(item.innerText, 20, y);
    y += 10;

  });

  doc.save("Today_Health_Summary.pdf");

};