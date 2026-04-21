/*************** 1. Firebase (เลือกใส่หรือข้ามได้) ***************/
let statsRef = null;  // ถ้าเชื่อม Firebase สำเร็จจะกำหนดค่าให้ตัวนี้

try {
  const firebaseConfig = {
    apiKey: "AIzaSyD8NPsXcmDAgA96NoqEoAcOxq0oaiaW1dg",
    authDomain: "thaiday-75c16.firebaseapp.com",
    projectId: "thaiday-75c16",
    storageBucket: "thaiday-75c16.firebasestorage.app",
    messagingSenderId: "616678602146",
    appId: "1:616678602146:web:ff1b4598e1158ebc632efb",
    measurementId: "G-7MLZBSY6JW"
  };

  // ถ้า firebase ถูกโหลดและยังไม่มี app ให้สร้าง
  if (typeof firebase !== "undefined") {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    const db = firebase.firestore();
    statsRef = db.collection("gameStats").doc("usage");
  }
} catch (e) {
  console.warn("เชื่อม Firebase ไม่ได้ เกมจะเล่นได้แต่ไม่เก็บจำนวนผู้เล่น", e);
}

/*************** 2. ข้อมูลคำถาม ***************/
const questions = [
  {
    image: "q1.jpg",
    options: ["พะอืดพอม", "พะอืดพะอม"],
    correctIndex: 1
  },
  {
    image: "q2.jpg",
    options: ["มัคคุเทศน์", "มัคคุเทศก์"],
    correctIndex: 1
  },
  {
    image: "q3.jpg",
    options: ["กงศุล", "กงสุล"],
    correctIndex: 1
  },
  {
    image: "q4.jpg",
    options: ["กฏหมาย", "กฎหมาย"],
    correctIndex: 1
  },
  {
    image: "q5.jpg",
    options: [ "กิจจะลักษณะ","กิจลักษณะ"],
    correctIndex: 0
  },
  {
    image: "q6.jpg",
    options: ["กิตติมาศักดิ์", "กิตติมศักดิ์"],
    correctIndex: 1
  },
  {
    image: "q7.jpg",
    options: ["จตุปัจจัย", "จัตุปัจจัย"],
    correctIndex: 0
  },
  {
    image: "q8.jpg",
    options: ["ประจันบาน", "ประจัญบาน"],
    correctIndex: 1
  },
  {
    image: "q9.jpg",
    options: ["เผ่าพันธุ์", "เผ่าพันธ์"],
    correctIndex: 0
  },
  {
    image: "q10.jpg",
    options: ["พหูสูต", "พหูสูตร"],
    correctIndex: 0
  }
];

const TOTAL_QUESTIONS = questions.length;

/*************** 3. ตัวแปรสถานะเกม ***************/
let currentIndex = 0;
let score = 0;
let wrongAnswers = []; // {wrong, correct}

/*************** 4. อ้างอิง DOM ***************/
const screenStart = document.getElementById("screen-start");
const screenReady = document.getElementById("screen-ready");
const screenQuiz = document.getElementById("screen-quiz");
const screenResult = document.getElementById("screen-result");

const btnStart = document.getElementById("btn-start");
const btnRestart = document.getElementById("btn-restart");

const usageCountText = document.getElementById("usage-count");
const countdownNumber = document.getElementById("countdown-number");

const questionNumberEl = document.getElementById("question-number");
const questionImageEl = document.getElementById("question-image");
const choiceBtn0 = document.getElementById("choice-0");
const choiceBtn1 = document.getElementById("choice-1");
const progressText = document.getElementById("progress-text");

const finalScoreEl = document.getElementById("final-score");
const wrongTableBody = document.getElementById("wrong-table-body");

/*************** 5. ฟังก์ชันช่วย ***************/
function showScreen(screen) {
  [screenStart, screenReady, screenQuiz, screenResult].forEach(s => {
    s.classList.remove("active");
  });
  screen.classList.add("active");
}

// อ่านจำนวนผู้เล่นจาก Firestore (ถ้าใช้ได้)
function listenUsage() {
  if (!statsRef || !usageCountText) return;

  statsRef.onSnapshot(
    doc => {
      if (doc.exists) {
        const data = doc.data();
        const count = data.playCount || 0;
        usageCountText.textContent = `จำนวนผู้เล่นทั้งหมด: ${count} คน`;
      } else {
        usageCountText.textContent = "จำนวนผู้เล่นทั้งหมด: 0 คน";
      }
    },
    err => {
      console.error("Error listening usage:", err);
    }
  );
}

// เพิ่มจำนวนผู้เล่น 1 ครั้งทุกครั้งที่เริ่มเกม
function incrementUsage() {
  if (!statsRef) return; // ถ้าไม่ต่อ Firebase ก็ข้าม
  statsRef
    .set(
      {
        playCount: firebase.firestore.FieldValue.increment(1)
      },
      { merge: true }
    )
    .catch(err => {
      console.error("Error updating play count:", err);
    });
}

// เริ่มเกม: reset state + นับคนใช้งาน
function startGame() {
  currentIndex = 0;
  score = 0;
  wrongAnswers = [];

  incrementUsage();

  showScreen(screenReady);
  startCountdown();
}

// จับเวลานับถอยหลัง 3-2-1 แล้วเข้า quiz
function startCountdown() {
  let time = 3;
  countdownNumber.textContent = time;

  const timer = setInterval(() => {
    time--;
    countdownNumber.textContent = time;
    if (time <= 0) {
      clearInterval(timer);
      showScreen(screenQuiz);
      loadQuestion();
    }
  }, 1000);
}

// โหลดคำถาม
function loadQuestion() {
  const q = questions[currentIndex];
  questionNumberEl.textContent = currentIndex + 1;
  questionImageEl.src = q.image;
  questionImageEl.alt = `ภาพคำถามที่ ${currentIndex + 1}`;

  choiceBtn0.textContent = q.options[0];
  choiceBtn1.textContent = q.options[1];

  progressText.textContent = `ข้อที่ ${currentIndex + 1} จาก ${TOTAL_QUESTIONS}`;
}

// เลือกคำตอบ
function handleAnswer(choiceIndex) {
  const q = questions[currentIndex];
  const correctIndex = q.correctIndex;

  const isCorrect = choiceIndex === correctIndex;
  if (isCorrect) {
    score++;
  } else {
    wrongAnswers.push({
      wrong: q.options[choiceIndex],
      correct: q.options[correctIndex]
    });
  }

  const selectedBtn = choiceIndex === 0 ? choiceBtn0 : choiceBtn1;
  selectedBtn.style.background = isCorrect ? "#c9ffd8" : "#ffd6d6";

  setTimeout(() => {
    choiceBtn0.style.background = "#ffffff";
    choiceBtn1.style.background = "#ffffff";

    currentIndex++;
    if (currentIndex < TOTAL_QUESTIONS) {
      loadQuestion();
    } else {
      showResult();
    }
  }, 450);
}

// แสดงหน้าสรุปคะแนน
function showResult() {
  showScreen(screenResult);
  finalScoreEl.textContent = `${score}/${TOTAL_QUESTIONS}`;

  wrongTableBody.innerHTML = "";

  if (wrongAnswers.length === 0) {
    const row = document.createElement("tr");
    const td1 = document.createElement("td");
    const td2 = document.createElement("td");
    td1.textContent = "-";
    td2.textContent = "เก่งมาก! ไม่มีคำที่เขียนผิด";
    row.appendChild(td1);
    row.appendChild(td2);
    wrongTableBody.appendChild(row);
  } else {
    wrongAnswers.forEach(item => {
      const row = document.createElement("tr");
      const tdWrong = document.createElement("td");
      const tdCorrect = document.createElement("td");
      tdWrong.textContent = item.wrong;
      tdCorrect.textContent = item.correct;
      row.appendChild(tdWrong);
      row.appendChild(tdCorrect);
      wrongTableBody.appendChild(row);
    });
  }
}

// เริ่มใหม่
function restartGame() {
  showScreen(screenStart);
}

/*************** 6. Event Listeners ***************/
if (btnStart) {
  btnStart.addEventListener("click", startGame);
}
if (btnRestart) {
  btnRestart.addEventListener("click", restartGame);
}

if (choiceBtn0 && choiceBtn1) {
  choiceBtn0.addEventListener("click", () => handleAnswer(0));
  choiceBtn1.addEventListener("click", () => handleAnswer(1));
}

// ฟังจำนวนผู้เล่น ถ้ามี Firebase
listenUsage();
