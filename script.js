const protocols = [
  { label: "Wake up early", tag: "WU" },
  { label: "Run", tag: "RN" },
  { label: "Study", tag: "ST" },
  { label: "Content Creation", tag: "CC" },
  { label: "No Fap", tag: "NF" },
  { label: "Water Intake (2L)", tag: "WT" },
  { label: "No Junk Food", tag: "NJ" },
  { label: "Japanese", tag: "JP" },
  { label: "Edge Rewards", tag: "ER" },
  { label: "Arcade", tag: "AR" },
  { label: "Reading (Rich Dad Poor Dad)", tag: "RB" },
  { label: "Plan for Tomorrow", tag: "PT" },
  { label: "Journal", tag: "JR" },
];

const daysInMonth = 31;
const states = ["empty", "check", "cross", "circle"];
const symbols = {
  empty: "",
  check: "v",
  cross: "x",
  circle: "o",
};
const postSymbols = {
  empty: "-",
  check: "v",
  cross: "x",
  circle: "o",
};
const storageKey = "daily-timetable-state-v1";
const metaStorageKey = "daily-timetable-meta-v1";

const grid = document.getElementById("tracker-grid");
const xLabels = document.getElementById("x-labels");
const yLabels = document.getElementById("y-labels");
const canvas = document.getElementById("trend-canvas");
const postList = document.getElementById("post-list");
const summaryDayInput = document.getElementById("summary-day");
const challengeTotalInput = document.getElementById("challenge-total");
const screenTimeInput = document.getElementById("screen-time");
const postScore = document.getElementById("post-score");
const postDay = document.getElementById("post-day");
const postTotal = document.getElementById("post-total");
const postTags = document.getElementById("post-tags");
const printBtn = document.getElementById("print-btn");

let state = loadState();
let meta = loadMeta();
let summaryDay = clampNumber(meta.summaryDay, 1, daysInMonth, 1);

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(saved) || saved.length !== protocols.length) {
      return createEmptyState();
    }
    const isValid = saved.every(
      (row) => Array.isArray(row) && row.length === daysInMonth
    );
    if (!isValid) {
      return createEmptyState();
    }
    return saved;
  } catch (error) {
    return createEmptyState();
  }
}

function loadMeta() {
  const today = new Date();
  const fallback = {
    summaryDay: Math.min(today.getDate(), daysInMonth),
    challengeTotal: 365,
    screenTimeByDay: {},
    hashtags: "#MentalStrength #DailyHabits #ConsistencyChallenge #guyrandomcreates",
  };

  try {
    const saved = JSON.parse(localStorage.getItem(metaStorageKey));
    if (!saved || typeof saved !== "object") {
      return fallback;
    }

    return {
      summaryDay: clampNumber(saved.summaryDay, 1, daysInMonth, fallback.summaryDay),
      challengeTotal: clampNumber(saved.challengeTotal, 1, 365, fallback.challengeTotal),
      screenTimeByDay:
        saved.screenTimeByDay && typeof saved.screenTimeByDay === "object"
          ? saved.screenTimeByDay
          : {},
      hashtags: typeof saved.hashtags === "string" ? saved.hashtags : fallback.hashtags,
    };
  } catch (error) {
    return fallback;
  }
}

function createEmptyState() {
  return Array.from({ length: protocols.length }, () =>
    Array.from({ length: daysInMonth }, () => "empty")
  );
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function saveMeta() {
  localStorage.setItem(metaStorageKey, JSON.stringify(meta));
}

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function applyState(cell, nextState) {
  cell.classList.remove("state-check", "state-cross", "state-circle");
  if (nextState !== "empty") {
    cell.classList.add(`state-${nextState}`);
  }
  cell.textContent = symbols[nextState];
}

function cycleState(rowIndex, dayIndex, cell) {
  const current = state[rowIndex][dayIndex];
  const nextIndex = (states.indexOf(current) + 1) % states.length;
  const nextState = states[nextIndex];
  state[rowIndex][dayIndex] = nextState;
  applyState(cell, nextState);
  saveState();
  drawChart();
  updatePostSummary();
}

function buildGrid() {
  grid.innerHTML = "";
  grid.appendChild(makeCell("Protocols", "head head-left"));
  for (let day = 1; day <= daysInMonth; day += 1) {
    grid.appendChild(makeCell(String(day), "head"));
  }

  protocols.forEach((protocol, rowIndex) => {
    grid.appendChild(makeCell(protocol.label, "label"));
    for (let dayIndex = 0; dayIndex < daysInMonth; dayIndex += 1) {
      const cell = makeCell("", "entry");
      cell.dataset.row = String(rowIndex);
      cell.dataset.day = String(dayIndex);
      applyState(cell, state[rowIndex][dayIndex]);
      cell.addEventListener("click", () => {
        cycleState(rowIndex, dayIndex, cell);
      });
      grid.appendChild(cell);
    }
  });
}

function makeCell(text, className) {
  const cell = document.createElement("div");
  cell.className = `cell ${className}`;
  cell.textContent = text;
  return cell;
}

function fillLabels() {
  xLabels.innerHTML = "";
  yLabels.innerHTML = "";

  for (let day = 1; day <= daysInMonth; day += 1) {
    const label = document.createElement("span");
    label.textContent = String(day);
    xLabels.appendChild(label);
  }

  for (let score = protocols.length; score >= 1; score -= 1) {
    const label = document.createElement("span");
    label.textContent = String(score);
    yLabels.appendChild(label);
  }
}

function computeDayScores() {
  const scores = Array.from({ length: daysInMonth }, () => 0);
  for (let rowIndex = 0; rowIndex < protocols.length; rowIndex += 1) {
    for (let dayIndex = 0; dayIndex < daysInMonth; dayIndex += 1) {
      if (state[rowIndex][dayIndex] === "check") {
        scores[dayIndex] += 1;
      }
    }
  }
  return scores;
}

function computeScoreForDay(dayIndex) {
  let score = 0;
  for (let rowIndex = 0; rowIndex < protocols.length; rowIndex += 1) {
    if (state[rowIndex][dayIndex] === "check") {
      score += 1;
    }
  }
  return score;
}

function updatePostSummary() {
  if (!postList) {
    return;
  }

  const dayIndex = summaryDay - 1;
  postDay.textContent = String(summaryDay);
  postTotal.textContent = String(meta.challengeTotal);

  postList.innerHTML = "";
  protocols.forEach((protocol, rowIndex) => {
    const item = document.createElement("li");
    const icon = document.createElement("span");
    icon.className = "post-icon";
    icon.textContent = protocol.tag;

    const text = document.createElement("span");
    text.className = "post-text";
    text.textContent = protocol.label;

    const status = document.createElement("span");
    const stateValue = state[rowIndex][dayIndex];
    status.className = `post-status status-${stateValue}`;
    status.textContent = postSymbols[stateValue];

    item.append(icon, text, status);
    postList.appendChild(item);
  });

  const score = computeScoreForDay(dayIndex);
  postScore.textContent = `Score: ${score} / ${protocols.length}`;
  screenTimeInput.value = meta.screenTimeByDay[String(summaryDay)] || "";
  postTags.value = meta.hashtags;
}

function drawChart() {
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, width, height);

  const dayCount = daysInMonth;
  const yCount = protocols.length;
  const cellW = width / dayCount;
  const cellH = height / yCount;

  ctx.strokeStyle = "#c7bda9";
  ctx.lineWidth = 1;

  for (let i = 0; i <= dayCount; i += 1) {
    const x = Math.round(i * cellW) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let j = 0; j <= yCount; j += 1) {
    const y = Math.round(j * cellH) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const scores = computeDayScores();
  ctx.strokeStyle = "#345995";
  ctx.lineWidth = 2;
  ctx.beginPath();

  scores.forEach((score, index) => {
    const x = cellW * (index + 0.5);
    const y = height - (score / yCount) * height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.stroke();

  ctx.fillStyle = "#1c4e80";
  scores.forEach((score, index) => {
    const x = cellW * (index + 0.5);
    const y = height - (score / yCount) * height;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
}

buildGrid();
fillLabels();
drawChart();
updatePostSummary();
window.addEventListener("resize", drawChart);

summaryDayInput.value = String(summaryDay);
challengeTotalInput.value = String(meta.challengeTotal);
postTags.value = meta.hashtags;

summaryDayInput.addEventListener("input", () => {
  summaryDay = clampNumber(summaryDayInput.value, 1, daysInMonth, summaryDay);
  summaryDayInput.value = String(summaryDay);
  meta.summaryDay = summaryDay;
  saveMeta();
  updatePostSummary();
});

challengeTotalInput.addEventListener("input", () => {
  meta.challengeTotal = clampNumber(
    challengeTotalInput.value,
    1,
    365,
    meta.challengeTotal
  );
  challengeTotalInput.value = String(meta.challengeTotal);
  saveMeta();
  updatePostSummary();
});

screenTimeInput.addEventListener("input", () => {
  meta.screenTimeByDay[String(summaryDay)] = screenTimeInput.value.trim();
  saveMeta();
  updatePostSummary();
});

postTags.addEventListener("input", () => {
  meta.hashtags = postTags.value;
  saveMeta();
});

printBtn.addEventListener("click", () => {
  window.print();
});
