const calendarEl = document.getElementById("calendar");
const monthLabel = document.getElementById("monthLabel");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const todayBtn = document.getElementById("todayBtn");
const notifyBtn = document.getElementById("notifyBtn");

const modal = document.getElementById("dayModal");
const closeModalBtn = document.getElementById("closeModal");
const modalDateTitle = document.getElementById("modalDateTitle");
const holidayText = document.getElementById("holidayText");

const dutyList = document.getElementById("dutyList");
const dutyForm = document.getElementById("dutyForm");
const editingDutyIdInput = document.getElementById("editingDutyId");
const personInput = document.getElementById("person");
const dutyTypeInput = document.getElementById("dutyType");
const saveDutyBtn = document.getElementById("saveDutyBtn");
const cancelDutyEditBtn = document.getElementById("cancelDutyEditBtn");

const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const editingTaskIdInput = document.getElementById("editingTaskId");
const taskTextInput = document.getElementById("taskText");
const taskReminderInput = document.getElementById("taskReminder");
const saveTaskBtn = document.getElementById("saveTaskBtn");
const cancelTaskEditBtn = document.getElementById("cancelTaskEditBtn");

let currentDate = new Date();
let selectedDateKey = "";
let notificationTimers = [];

const DUTY_KEY = "dutyCalendarV6Duties";
const TASK_KEY = "dutyCalendarV6Tasks";
const EMAIL_TO = "anicetojm@gmail.com";
const EMAIL_ENDPOINT = "https://formsubmit.co/ajax/" + EMAIL_TO;

const fixedMaltaHolidays = {
  "01-01": "New Year's Day",
  "02-10": "Feast of St Paul's Shipwreck",
  "03-19": "Feast of St Joseph",
  "03-31": "Freedom Day",
  "05-01": "Worker's Day",
  "06-07": "Sette Giugno",
  "06-29": "Feast of St Peter and St Paul",
  "08-15": "Feast of the Assumption",
  "09-08": "Victory Day",
  "09-21": "Independence Day",
  "12-08": "Feast of the Immaculate Conception",
  "12-13": "Republic Day",
  "12-25": "Christmas Day"
};

function getDuties() {
  return JSON.parse(localStorage.getItem(DUTY_KEY)) || [];
}

function saveDuties(duties) {
  localStorage.setItem(DUTY_KEY, JSON.stringify(duties));
}

function getTasks() {
  return JSON.parse(localStorage.getItem(TASK_KEY)) || [];
}

function saveTasks(tasks) {
  localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
}

function getPersonName(person) {
  return person === "anne" ? "Anne" : "Jai";
}

async function sendCalendarEmail(action, itemType, details) {
  const subject = `Duty Calendar ${action}: ${itemType}`;

  const messageLines = [
    `Action: ${action}`,
    `Type: ${itemType}`,
    `Date: ${details.date || selectedDateKey || ""}`,
    details.person ? `Name: ${getPersonName(details.person)}` : "",
    details.duty ? `Duty: ${details.duty}` : "",
    details.text ? `Task: ${details.text}` : "",
    details.reminder ? `Reminder: ${details.reminder.replace("T", " ")}` : "",
    "",
    "Sent from Duty Calendar app"
  ].filter(Boolean);

  try {
    const response = await fetch(EMAIL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        _subject: subject,
        _captcha: "false",
        app: "Duty Calendar",
        action: action,
        type: itemType,
        date: details.date || selectedDateKey || "",
        name: details.person ? getPersonName(details.person) : "",
        duty: details.duty || "",
        task: details.text || "",
        reminder: details.reminder ? details.reminder.replace("T", " ") : "",
        message: messageLines.join("\n")
      })
    });

    if (!response.ok) {
      console.warn("Email notification was not accepted by the email service.");
    }
  } catch (error) {
    console.warn("Email notification failed. Check internet connection or FormSubmit confirmation.", error);
  }
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function pad(number) {
  return String(number).padStart(2, "0");
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}


function parseLocalDateTime(value) {
  if (!value) return null;

  const parts = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!parts) return null;

  const [, year, month, day, hour, minute] = parts.map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function formatDateTimeLocal(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatReminderDisplay(task) {
  if (task.reminder) {
    return task.reminder.replace("T", " ");
  }

  if (task.reminderTimestamp) {
    return formatDateTimeLocal(new Date(task.reminderTimestamp)).replace("T", " ");
  }

  return "";
}

function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function getMaltaHoliday(date) {
  const fixedKey = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  if (fixedMaltaHolidays[fixedKey]) return fixedMaltaHolidays[fixedKey];

  const easter = getEasterSunday(date.getFullYear());
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);

  if (dateKey(date) === dateKey(goodFriday)) return "Good Friday";
  return "";
}

function renderCalendar() {
  calendarEl.innerHTML = "";

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  monthLabel.textContent = currentDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const firstOfMonth = new Date(year, month, 1);
  const mondayBasedOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - mondayBasedOffset);

  const todayKey = dateKey(new Date());
  const duties = getDuties();
  const tasks = getTasks();

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + i);

    const key = dateKey(cellDate);
    const dayDuties = duties.filter(duty => duty.date === key);
    const dayTasks = tasks.filter(task => task.date === key);
    const holiday = getMaltaHoliday(cellDate);

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day";

    if (cellDate.getMonth() !== month) cell.classList.add("outside");
    if (key === todayKey) cell.classList.add("today");

    const dateNumber = document.createElement("span");
    dateNumber.className = "date-number";
    dateNumber.textContent = cellDate.getDate();
    cell.appendChild(dateNumber);

    if (holiday) {
      const holidayPill = document.createElement("span");
      holidayPill.className = "holiday-pill";
      holidayPill.textContent = holiday;
      cell.appendChild(holidayPill);
    }

    dayDuties.slice(0, 2).forEach(duty => {
      const dutyPill = document.createElement("span");
      dutyPill.className = `duty-pill ${duty.person}`;
      dutyPill.textContent = duty.duty;
      cell.appendChild(dutyPill);
    });

    dayTasks.slice(0, 2).forEach(task => {
      const taskPill = document.createElement("span");
      taskPill.className = "task-pill";
      taskPill.textContent = `Task: ${task.text}`;
      cell.appendChild(taskPill);
    });

    const hiddenCount = Math.max(dayDuties.length - 2, 0) + Math.max(dayTasks.length - 2, 0);
    if (hiddenCount > 0) {
      const moreText = document.createElement("span");
      moreText.className = "more-text";
      moreText.textContent = `+${hiddenCount} more`;
      cell.appendChild(moreText);
    }

    cell.addEventListener("click", () => openDay(cellDate));
    calendarEl.appendChild(cell);
  }
}

function openDay(date) {
  selectedDateKey = dateKey(date);
  modalDateTitle.textContent = formatDate(date);

  const holiday = getMaltaHoliday(date);
  holidayText.textContent = holiday ? `Malta Holiday: ${holiday}` : "";

  clearDutyEditMode();
  clearTaskEditMode();
  setDefaultTaskReminder(date);
  renderDayDuties();
  renderDayTasks();

  modal.classList.remove("hidden");
}

function closeDay() {
  modal.classList.add("hidden");
  clearDutyEditMode();
  clearTaskEditMode();
}

function renderDayDuties() {
  dutyList.innerHTML = "";
  const dayDuties = getDuties().filter(duty => duty.date === selectedDateKey);

  if (!dayDuties.length) {
    dutyList.innerHTML = '<p class="empty-text">No duty added yet.</p>';
    return;
  }

  dayDuties.forEach(duty => {
    const card = document.createElement("div");
    card.className = "entry-card";
    const personName = getPersonName(duty.person);

    card.innerHTML = `
      <div>
        <strong>${duty.duty}</strong>
        <small>${personName}</small>
      </div>
      <div class="entry-actions">
        <button type="button" data-kind="duty" data-action="edit" data-id="${duty.id}">Edit</button>
        <button type="button" class="delete-btn" data-kind="duty" data-action="delete" data-id="${duty.id}">Delete</button>
      </div>
    `;

    dutyList.appendChild(card);
  });
}

function renderDayTasks() {
  taskList.innerHTML = "";
  const dayTasks = getTasks().filter(task => task.date === selectedDateKey);

  if (!dayTasks.length) {
    taskList.innerHTML = '<p class="empty-text">No task added yet.</p>';
    return;
  }

  dayTasks.forEach(task => {
    const card = document.createElement("div");
    card.className = "entry-card";

    const reminderText = task.reminder || task.reminderTimestamp
      ? `Reminder: ${formatReminderDisplay(task)}`
      : "No reminder";

    card.innerHTML = `
      <div>
        <strong>${task.text}</strong>
        <small>${reminderText}</small>
      </div>
      <div class="entry-actions">
        <button type="button" data-kind="task" data-action="edit" data-id="${task.id}">Edit</button>
        <button type="button" class="delete-btn" data-kind="task" data-action="delete" data-id="${task.id}">Delete</button>
      </div>
    `;

    taskList.appendChild(card);
  });
}

function clearDutyEditMode() {
  editingDutyIdInput.value = "";
  dutyForm.reset();
  personInput.value = "anne";
  saveDutyBtn.textContent = "Save Duty";
  cancelDutyEditBtn.classList.add("hidden");
}

function clearTaskEditMode() {
  editingTaskIdInput.value = "";
  taskForm.reset();
  saveTaskBtn.textContent = "Save Task";
  cancelTaskEditBtn.classList.add("hidden");
}

function setDefaultTaskReminder(date) {
  const defaultReminder = new Date(date);
  defaultReminder.setHours(9, 0, 0, 0);
  taskReminderInput.value = formatDateTimeLocal(defaultReminder);
}

function addOrUpdateDuty(event) {
  event.preventDefault();

  const duties = getDuties();
  const editingId = editingDutyIdInput.value;

  const dutyData = {
    date: selectedDateKey,
    person: personInput.value,
    duty: dutyTypeInput.value
  };

  let emailAction = "Added";

  if (editingId) {
    const index = duties.findIndex(duty => duty.id === editingId);
    if (index !== -1) {
      duties[index] = { ...duties[index], ...dutyData };
      emailAction = "Updated";
    }
  } else {
    duties.push({
      id: makeId(),
      ...dutyData
    });
  }

  saveDuties(duties);
  sendCalendarEmail(emailAction, "Duty", dutyData);
  clearDutyEditMode();
  renderDayDuties();
  renderCalendar();
}

function addOrUpdateTask(event) {
  event.preventDefault();

  if (!taskTextInput.value.trim()) {
    alert("Please enter a task.");
    return;
  }

  if (!taskReminderInput.value) {
    alert("Please select a reminder date and time.");
    return;
  }

  const reminderDate = parseLocalDateTime(taskReminderInput.value);

  if (!reminderDate) {
    alert("Invalid reminder date/time.");
    return;
  }

  const tasks = getTasks();
  const editingId = editingTaskIdInput.value;

  const taskData = {
    date: selectedDateKey,
    text: taskTextInput.value.trim(),
    reminder: taskReminderInput.value,
    reminderTimestamp: reminderDate.getTime(),
    notified: false
  };

  let emailAction = "Added";

  if (editingId) {
    const index = tasks.findIndex(task => task.id === editingId);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...taskData };
      emailAction = "Updated";
    }
  } else {
    tasks.push({
      id: makeId(),
      ...taskData
    });
  }

  saveTasks(tasks);
  sendCalendarEmail(emailAction, "Task", taskData);
  clearTaskEditMode();
  setDefaultTaskReminder(new Date(selectedDateKey + "T00:00:00"));
  renderDayTasks();
  renderCalendar();
  scheduleTaskNotifications();
}

function editDuty(id) {
  const duty = getDuties().find(item => item.id === id);
  if (!duty) return;

  editingDutyIdInput.value = duty.id;
  personInput.value = duty.person;
  dutyTypeInput.value = duty.duty;
  saveDutyBtn.textContent = "Update Duty";
  cancelDutyEditBtn.classList.remove("hidden");
}

function editTask(id) {
  const task = getTasks().find(item => item.id === id);
  if (!task) return;

  editingTaskIdInput.value = task.id;
  taskTextInput.value = task.text;
  if (task.reminderTimestamp) {
    taskReminderInput.value = formatDateTimeLocal(new Date(task.reminderTimestamp));
  } else {
    taskReminderInput.value = task.reminder || "";
  }
  saveTaskBtn.textContent = "Update Task";
  cancelTaskEditBtn.classList.remove("hidden");
}

function deleteDuty(id) {
  if (!confirm("Delete this duty?")) return;

  const currentDuties = getDuties();
  const deletedDuty = currentDuties.find(duty => duty.id === id);
  const duties = currentDuties.filter(duty => duty.id !== id);

  saveDuties(duties);
  if (deletedDuty) sendCalendarEmail("Deleted", "Duty", deletedDuty);

  clearDutyEditMode();
  renderDayDuties();
  renderCalendar();
}

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;

  const currentTasks = getTasks();
  const deletedTask = currentTasks.find(task => task.id === id);
  const tasks = currentTasks.filter(task => task.id !== id);

  saveTasks(tasks);
  if (deletedTask) sendCalendarEmail("Deleted", "Task", deletedTask);

  clearTaskEditMode();
  renderDayTasks();
  renderCalendar();
  scheduleTaskNotifications();
}

function showTaskNotification(task) {
  let browserNotificationShown = false;

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification("Task Reminder", {
        body: task.text,
        requireInteraction: true
      });
      browserNotificationShown = true;
    } catch (error) {
      browserNotificationShown = false;
    }
  }

  showInAppReminder(task);

  if (!browserNotificationShown) {
    console.warn("Browser notification was not shown. In-app reminder displayed instead.");
  }
}

function showInAppReminder(task) {
  const existing = document.getElementById("reminderPopup");
  if (existing) existing.remove();

  const popup = document.createElement("div");
  popup.id = "reminderPopup";
  popup.innerHTML = `
    <div class="reminder-popup-card">
      <strong>Task Reminder</strong>
      <p>${escapeHtml(task.text)}</p>
      <button type="button" id="dismissReminder">Dismiss</button>
    </div>
  `;

  document.body.appendChild(popup);

  document.getElementById("dismissReminder").addEventListener("click", () => {
    popup.remove();
  });

  try {
    const beep = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=");
    beep.play().catch(() => {});
  } catch (error) {}
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function checkDueTaskNotifications() {
  const now = Date.now();
  const tasks = getTasks();
  let changed = false;

  tasks.forEach(task => {
    if ((!task.reminderTimestamp && !task.reminder) || task.notified) return;

    let reminderTime = Number(task.reminderTimestamp);

    if (!reminderTime && task.reminder) {
      const parsedReminder = parseLocalDateTime(task.reminder);
      reminderTime = parsedReminder ? parsedReminder.getTime() : NaN;

      if (!Number.isNaN(reminderTime)) {
        task.reminderTimestamp = reminderTime;
        changed = true;
      }
    }

    if (Number.isNaN(reminderTime)) return;

    if (reminderTime <= now) {
      showTaskNotification(task);
      task.notified = true;
      changed = true;
    }
  });

  if (changed) {
    saveTasks(tasks);
    if (selectedDateKey) renderDayTasks();
    renderCalendar();
  }
}

function scheduleTaskNotifications() {
  notificationTimers.forEach(timerId => clearInterval(timerId));
  notificationTimers = [];

  checkDueTaskNotifications();

  const intervalId = setInterval(checkDueTaskNotifications, 1000);
  notificationTimers.push(intervalId);
}

prevMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

todayBtn.addEventListener("click", () => {
  currentDate = new Date();
  renderCalendar();
});

notifyBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("This browser does not support notifications.");
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    try {
      new Notification("Duty Calendar", {
        body: "Notifications are enabled for task reminders.",
        requireInteraction: true
      });
    } catch (error) {
      showInAppReminder({ text: "Notifications are enabled, but your browser blocked the system notification. In-app reminders will still work." });
    }

    alert("Notifications enabled. Keep this calendar tab open for task reminders to appear.");
    scheduleTaskNotifications();
  } else {
    alert("Notifications were not enabled. Please allow notifications in your browser settings.");
  }
});

closeModalBtn.addEventListener("click", closeDay);
cancelDutyEditBtn.addEventListener("click", clearDutyEditMode);
cancelTaskEditBtn.addEventListener("click", () => {
  clearTaskEditMode();
  setDefaultTaskReminder(new Date(selectedDateKey + "T00:00:00"));
});

dutyForm.addEventListener("submit", addOrUpdateDuty);
taskForm.addEventListener("submit", addOrUpdateTask);

dutyList.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.action === "edit") editDuty(button.dataset.id);
  if (button.dataset.action === "delete") deleteDuty(button.dataset.id);
});

taskList.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.action === "edit") editTask(button.dataset.id);
  if (button.dataset.action === "delete") deleteTask(button.dataset.id);
});

modal.addEventListener("click", event => {
  if (event.target === modal) closeDay();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkDueTaskNotifications();
});

window.addEventListener("focus", checkDueTaskNotifications);

renderCalendar();
scheduleTaskNotifications();
