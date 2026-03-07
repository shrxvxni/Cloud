import { auth, db } from "./firebase-config.js";

import { signInWithEmailAndPassword }
from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";

import { ref, onValue }
from "https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js";

let pulseChart;

const labels = [];
const waveform = [];

const maxPoints = 50;

let lastUpdateTime = Date.now();


// CLOCK
setInterval(()=>{
 document.getElementById("clock").textContent =
 new Date().toLocaleTimeString();
},1000);


// DEVICE OFFLINE WARNING
setInterval(()=>{

 if(Date.now()-lastUpdateTime>5000){

  document.getElementById("pulse").textContent="--";

  const alertBox=document.getElementById("pulse-alert");
  alertBox.textContent="⚠ No live data from device";
  alertBox.style.color="gray";

 }

},5000);


// LOGIN
window.login=function(){

 const email=document.getElementById("email").value;
 const password=document.getElementById("password").value;

 signInWithEmailAndPassword(auth,email,password)

 .then(()=>{

  document.getElementById("loginSection").style.display="none";
  document.getElementById("dashboardSection").style.display="block";

  startChart();
  readLiveData();

 })

 .catch((err)=>{
  alert("Login Failed: "+err.message);
 });

};


// CHART
function startChart(){

 const ctx=document.getElementById("pulseChart").getContext("2d");

 pulseChart=new Chart(ctx,{

  type:"line",

  data:{
   labels:labels,
   datasets:[{
    label:"Pulse Waveform",
    data:waveform,
    borderColor:"red",
    tension:0.25,
    fill:false,
    pointRadius:0
   }]
  },

  options:{
   responsive:true,
   animation:false,
   scales:{
    y:{
     min:300,
     max:800
    }
   }
  }

 });

}


// FIREBASE LISTENER
function readLiveData(){

 const sensorRef=ref(db,"sensorData");

 onValue(sensorRef,(snapshot)=>{

  const data=snapshot.val();

  if(!data) return;

  const pulse=data.pulse;
  const signal=data.signal;

  lastUpdateTime=Date.now();

  // BPM DISPLAY
  if(pulse>=30 && pulse<=200){

   document.getElementById("pulse").textContent=pulse;

  }

  const time=new Date().toLocaleTimeString();

  if(labels.length>=maxPoints){

   labels.shift();
   waveform.shift();

  }

  labels.push(time);
  waveform.push(signal);

  pulseChart.update();

 });

}


// EXPORT CSV
window.exportCSV=function(){

 let csv="Time,Signal\n";

 for(let i=0;i<labels.length;i++){

  csv+=`${labels[i]},${waveform[i]}\n`;

 }

 const blob=new Blob([csv],{type:"text/csv"});

 const link=document.createElement("a");

 link.href=URL.createObjectURL(blob);
 link.download="pulse_waveform.csv";

 link.click();

};
