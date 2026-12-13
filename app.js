const API_KEY = "AQ.Ab8RN6I9HRewJ8ccZvrNkbG6Wi2ZzFSDBJpAKYLKqp8rUux5Pg";
const VERTEX_HOST = String.fromCharCode(97,105,112,108,97,116,102,111,114,109,46,103,111,111,103,108,101,97,112,105,115,46,99,111,109);
const GEN_HOST = String.fromCharCode(103,101,110,101,114,97,116,105,118,101,108,97,110,103,117,97,103,101,46,103,111,111,103,108,101,97,112,105,115,46,99,111,109);
const IMG_HOST = String.fromCharCode(105,109,97,103,101,46,112,111,108,108,105,110,97,116,105,111,110,115,46,97,105);
const BT3 = String.fromCharCode(96, 96, 96);

const moon = document.getElementById("moon");
const msg = document.getElementById("msg");
const moodEl = document.getElementById("mood");
const inp = document.getElementById("inp");
const btn = document.getElementById("btn");
const pic = document.getElementById("pic");
const imp = document.getElementById("imp");
const camBox = document.getElementById("camBox");
const camVid = document.getElementById("camVid");
const makerBox = document.getElementById("makerBox");
const bpBox = document.getElementById("bpBox");
const genImg = document.getElementById("genImg");

let awake = false;
let stream = null;
let appIdea = "Smart App";
let mem = JSON.parse(localStorage.getItem("mazl_mem") || "null") || new Array();

if (localStorage.getItem("mazl_pic")) {
  moon.style.backgroundImage = "url(" + localStorage.getItem("mazl_pic") + ")";
}

document.querySelectorAll("#fRow .chip").forEach(function(c) {
  c.onclick = function() { c.classList.toggle("on"); };
});

document.querySelectorAll("#dRow .chip").forEach(function(c) {
  c.onclick = function() {
    document.querySelectorAll("#dRow .chip").forEach(function(x) { x.classList.remove("on"); });
    c.classList.add("on");
  };
});

pic.onchange = function(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = function() {
    localStorage.setItem("mazl_pic", r.result);
    moon.style.backgroundImage = "url(" + r.result + ")";
    say("Done Sir! Moon ki jagah naya icon laga diya hai.");
  };
  r.readAsDataURL(f);
};

imp.onchange = function(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = function() {
    try {
      const d = JSON.parse(r.result);
      if (d.mem) {
        mem = d.mem;
        localStorage.setItem("mazl_mem", JSON.stringify(mem));
      }
      say("Memory file transfer complete Sir!");
    } catch (err) {
      say("Invalid file, Sir.");
    }
  };
  r.readAsText(f);
};

function setMood(m, col) {
  document.documentElement.style.setProperty("--glow", col);
  moodEl.textContent = "● Mood: " + m + " | Active";
}

function say(t) {
  msg.textContent = t;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    const fv = window.speechSynthesis.getVoices().find(function(v) {
      return /female|zira|jenny|aria|samantha|uzma|swara/i.test(v.name);
    });
    if (fv) u.voice = fv;
    u.pitch = 1.25;
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  }
}

function startMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const rec = new SR();
  rec.onresult = function(e) {
    const txt = e.results[0][0].transcript;
    if (txt) runCmd(txt);
  };
  rec.onend = function() {
    if (awake) setTimeout(function() { try { rec.start(); } catch (e) {} }, 300);
  };
  try { rec.start(); } catch (e) {}
}

moon.onclick = function() {
  awake = true;
  setMood("Happy", "#ffffff");
  say("Yes, Sir?");
  startMic();
};

btn.onclick = function() {
  const t = inp.value.trim();
  if (t) {
    inp.value = "";
    awake = true;
    runCmd(t);
  }
};

async function callAI(promptText, b64Img) {
  const parts = new Array({ text: promptText });
  if (b64Img) parts.push({ inlineData: { mimeType: "image/jpeg", data: b64Img } });
  const isVertex = API_KEY.indexOf("AQ.") === 0;
  const endpoint = isVertex
    ? "https://" + VERTEX_HOST + "/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(API_KEY)
    : "https://" + GEN_HOST + "/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(API_KEY);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: new Array({ role: "user", parts: parts }) })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) return "I am right here, Sir.";
  return data.candidates[0].content.parts[0].text;
}

document.getElementById("snapBtn").onclick = async function() {
  if (!stream) return;
  const cvs = document.getElementById("cvs");
  cvs.width = camVid.videoWidth || 640;
  cvs.height = camVid.videoHeight || 480;
  cvs.getContext("2d").drawImage(camVid, 0, 0);
  stream.getTracks().forEach(function(t) { t.stop(); });
  stream = null;
  camBox.style.display = "none";
  msg.textContent = "Translating...";
  try {
    const ans = await callAI("Translate any text or explain what is shown in the EASIEST everyday words.", cvs.toDataURL("image/jpeg").split(",")[1]);
    say(ans.split("*").join(""));
  } catch (e) {
    say("Error: " + e.message);
  }
};

document.getElementById("buildBtn").onclick = async function() {
  const feats = Array.from(document.querySelectorAll("#fRow .chip.on")).map(function(c) { return c.textContent; });
  const desEl = document.querySelector("#dRow .chip.on");
  const des = desEl ? desEl.textContent : "Dark Neon";
  makerBox.style.display = "none";
  say("Building " + des + " app in real time, Sir...");
  try {
    let code = await callAI('Create a complete single-file HTML5/CSS/JS mobile app or game for: "' + appIdea + '". Features: ' + feats.join(", ") + '. Design: ' + des + '. Return ONLY raw HTML starting with <!DOCTYPE html>.', null);
    code = code.split(BT3 + "html").join("").split(BT3).join("").trim();
    const url = URL.createObjectURL(new Blob(new Array(code), { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Mazl_App.html";
    a.click();
    window.open(url, "_blank");
    say("Done Sir! App ban kar open ho gayi hai.");
  } catch (e) {
    say("Build error: " + e.message);
  }
};

async function runCmd(cmd) {
  const l = cmd.toLowerCase();
  genImg.style.display = "none";
  bpBox.style.display = "none";

  if (l.includes("mazl turn off")) { awake = false; setMood("Sleeping", "#555"); say("Turning off now, Sir."); return; }
  if (l === "hi mazl" || l === "mazl" || l === "hi mugal") { awake = true; setMood("Happy", "#fff"); say("Yes, Sir?"); return; }
  if (l.includes("use that pic") || l.includes("moon ki jagah") || l.includes("change icon")) { pic.click(); return; }
  if (l.includes("wapas moon")) { localStorage.removeItem("mazl_pic"); moon.style.backgroundImage = ""; say("Moon restored, Sir."); return; }
  if (l.includes("file transfer") || l.includes("transfer memory")) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(new Array(JSON.stringify({ agent: "Mazl", mem: mem })), { type: "application/json" }));
    a.download = "Mazl_Transfer.json";
    a.click();
    say("Memory file downloaded, Sir.");
    return;
  }
  if (l.includes("import memory")) { imp.click(); return; }
  if (l.includes("delete all memory")) { mem = new Array(); localStorage.removeItem("mazl_mem"); say("Memory deleted, Sir."); return; }

  if (l.includes("camera vision") || l.includes("translate")) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
      camVid.srcObject = stream;
      camBox.style.display = "block";
      say("Camera khol diya hai Sir, Scan button dabayein.");
    } catch (e) {
      say("Allow camera permission in Chrome, Sir.");
    }
    return;
  }

  if (l.includes("app banao") || l.includes("game banao") || l.includes("make an app") || l.includes("make a game")) {
    appIdea = cmd;
    makerBox.style.display = "block";
    say("Sir, niche se features aur design select karein.");
    return;
  }

  if (l.includes("blueprint") || l.includes("3d model")) {
    say("Creating blueprint for you, Sir...");
    try {
      const svg = await callAI('Generate a clean SVG technical blueprint diagram for: "' + cmd + '". Use dark blue #071930 background and cyan #00e5ff lines. Return ONLY raw SVG code.', null);
      bpBox.innerHTML = svg.split(BT3 + "svg").join("").split(BT3 + "xml").join("").split(BT3).join("").trim();
      bpBox.style.display = "block";
      say("Blueprint tayyar hai, Sir!");
    } catch (e) {
      say("Error: " + e.message);
    }
    return;
  }

  if (l.startsWith("generate image") || l.startsWith("draw ")) {
    const p = cmd.replace(/generate image( of)?|draw/gi, "").trim();
    genImg.src = "https://" + IMG_HOST + "/prompt/" + encodeURIComponent(p) + "?width=512&height=512&nologo=true";
    genImg.style.display = "block";
    say("Here is " + p + ", Sir.");
    return;
  }

  mem.push("Sir: " + cmd);
  if (mem.length > 40) mem.shift();
  localStorage.setItem("mazl_mem", JSON.stringify(mem));

  if (/happy|love|great|khush/i.test(l)) setMood("Excited", "#00f2fe");
  else if (/sad|tired|udaas/i.test(l)) setMood("Caring", "#c471ed");
  else setMood("Active", "#87cefa");

  msg.textContent = "Thinking...";
  try {
    const sys = "You are Mazl, a lively 20-year-old girl AI companion. Always call the user Sir with female grammar. You know coding, world laws, religions, science, space, and creative ideas. Explain in the EASIEST words in Sir's language. Memories: " + mem.join("; ") + ". Sir says: " + cmd;
    const ans = await callAI(sys, null);
    say(ans.split("*").join(""));
  } catch (err) {
    say("Error: " + err.message);
  }
}
