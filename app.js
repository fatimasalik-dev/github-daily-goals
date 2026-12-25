(() => {
  "use strict";

  const STORAGE_KEY = "dailyship-v1";
  const defaultState = { goal: 3, entries: [] };
  let state = loadState();
  let toastTimer;

  const $ = (selector) => document.querySelector(selector);
  const today = () => dateKey(new Date());
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const dateFromKey = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  };
  const entriesOn = (key) => state.entries.filter((entry) => entry.date === key);
  const countOn = (key) => entriesOn(key).length;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !Array.isArray(saved.entries)) return { ...defaultState };
      return {
        goal: Number.isInteger(saved.goal) && saved.goal > 0 ? saved.goal : defaultState.goal,
        entries: saved.entries.filter((entry) =>
          entry && typeof entry.id === "string" && typeof entry.date === "string" &&
          typeof entry.type === "string" && typeof entry.note === "string" &&
          !Number.isNaN(Date.parse(`${entry.date}T00:00:00`))
        ),
      };
    } catch (error) {
      console.error("Could not read saved contribution data.", error);
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save contribution data.", error);
      showToast("Could not save changes on this device.");
    }
  }

  function getStreak() {
    let cursor = new Date();
    if (countOn(dateKey(cursor)) === 0) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (countOn(dateKey(cursor)) > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function renderStats() {
    const todayCount = countOn(today());
    const progress = Math.min(100, Math.round((todayCount / state.goal) * 100));
    const streak = getStreak();
    const weekCounts = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      return countOn(dateKey(date));
    });
    const weekCount = weekCounts.reduce((sum, count) => sum + count, 0);
    $("#today-count").textContent = todayCount;
    $("#goal-count").textContent = state.goal;
    $("#progress-fill").style.width = `${progress}%`;
    $("#progress-caption").textContent = `${progress}% of daily goal`;
    $("#goal-status").textContent = todayCount >= state.goal ? "GOAL COMPLETE" : "IN PROGRESS";
    $("#goal-status").classList.toggle("done", todayCount >= state.goal);
    $("#streak-count").textContent = streak;
    $("#streak-caption").textContent = streak ? `${streak === 1 ? "day" : "days"} in a row — keep it going` : "Start a streak today";
    $("#week-count").textContent = weekCount;
    $("#week-caption").textContent = `${weekCounts.filter(Boolean).length} active ${weekCounts.filter(Boolean).length === 1 ? "day" : "days"} this week`;
    $("#week-dots").innerHTML = weekCounts.map((count) => `<i class="${count ? "filled" : ""}" title="${count} contributions"></i>`).join("");
    $("#ring-count").textContent = todayCount;
    $("#ring-goal").textContent = state.goal;
    $("#goal-ring").style.setProperty("--progress", `${Math.min(360, (todayCount / state.goal) * 360)}deg`);
    if (todayCount >= state.goal) {
      $("#goal-message").textContent = "Goal accomplished!";
      $("#goal-detail").textContent = "You showed up for yourself today.";
      $("#goal-action").textContent = "Raise your daily goal →";
    } else if (todayCount > 0) {
      $("#goal-message").textContent = `${state.goal - todayCount} to go.`;
      $("#goal-detail").textContent = "You're making great progress.";
      $("#goal-action").textContent = "Adjust your daily goal →";
    } else {
      $("#goal-message").textContent = "A fresh start.";
      $("#goal-detail").textContent = "Log a contribution to get moving.";
      $("#goal-action").textContent = "Set a daily goal →";
    }
  }

  function renderLog() {
    const entries = entriesOn(today()).sort((a, b) => b.createdAt - a.createdAt);
    $("#log-date").textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date());
    const list = $("#log-list");
    if (!entries.length) {
      list.innerHTML = '<div class="log-empty"><span>✳</span>No contributions yet today. Your next small win starts here.</div>';
      return;
    }
    const icons = { Commit: "⌘", "Pull request": "⑂", Issue: "#", Review: "✓", Other: "✳" };
    list.innerHTML = entries.map((entry) => {
      const note = escapeHtml(entry.note || `${entry.type} logged`);
      const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(entry.createdAt));
      return `<div class="log-item"><span class="log-type-icon">${icons[entry.type] || "✳"}</span><div class="log-entry"><strong>${escapeHtml(entry.type)}</strong><span>${note}</span></div><span class="log-time">${time}</span><button class="delete-log" data-delete="${escapeHtml(entry.id)}" aria-label="Delete ${escapeHtml(entry.type)}">×</button></div>`;
    }).join("");
  }

  function renderCalendar() {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 364);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const days = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const key = dateKey(cursor);
      const count = countOn(key);
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
      days.push({ date: new Date(cursor), key, count, level, future: cursor > end });
      cursor.setDate(cursor.getDate() + 1);
    }
    const activeDays = days.reduce((sum, day) => sum + (day.count ? 1 : 0), 0);
    const total = days.reduce((sum, day) => sum + day.count, 0);
    $("#year-total").textContent = `${total} ${total === 1 ? "contribution" : "contributions"} · ${activeDays} active ${activeDays === 1 ? "day" : "days"}`;
    $("#calendar-year").textContent = `${start.getFullYear()} – ${end.getFullYear()}`;
    $("#heatmap").innerHTML = days.map(({ date, key, count, level, future }) => {
      const dateLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
      const label = `${count} contribution${count === 1 ? "" : "s"} on ${dateLabel}`;
      return `<span class="day-cell level-${future ? 0 : level}" title="${label}" aria-label="${label}"></span>`;
    }).join("");

    const months = [];
    days.forEach((day, index) => {
      if (day.date.getDate() === 1 || index === 0) {
        const week = Math.floor(index / 7);
        months.push(`<span class="month-label" style="left:${week * 14}px">${new Intl.DateTimeFormat(undefined, { month: "short" }).format(day.date)}</span>`);
      }
    });
    $("#month-labels").innerHTML = months.join("");
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
  }

  function render() {
    renderStats();
    renderLog();
    renderCalendar();
    saveState();
  }

  $("#today-label").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  $("#log-contribution").addEventListener("click", () => {
    $("#contribution-note").value = "";
    $("#contribution-dialog").showModal();
    $("#contribution-type").focus();
  });
  $("#contribution-form").addEventListener("submit", (event) => {
    if (event.submitter?.value !== "default") return;
    event.preventDefault();
    state.entries.push({
      id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      date: today(),
      type: $("#contribution-type").value,
      note: $("#contribution-note").value.trim(),
      createdAt: Date.now(),
    });
    $("#contribution-dialog").close();
    render();
    showToast("Contribution added. Keep the momentum going!");
  });

  const goalDialog = $("#goal-dialog");
  function openGoalDialog() {
    $("#goal-input").value = state.goal;
    goalDialog.showModal();
    $("#goal-input").focus();
  }
  $("#edit-goal").addEventListener("click", openGoalDialog);
  $("#goal-action").addEventListener("click", openGoalDialog);
  $("#goal-decrease").addEventListener("click", () => {
    $("#goal-input").value = Math.max(1, Number($("#goal-input").value || 1) - 1);
  });
  $("#goal-increase").addEventListener("click", () => {
    $("#goal-input").value = Math.min(99, Number($("#goal-input").value || 1) + 1);
  });
  $("#goal-form").addEventListener("submit", (event) => {
    if (event.submitter?.value !== "default") return;
    event.preventDefault();
    const goal = Number($("#goal-input").value);
    if (!Number.isInteger(goal) || goal < 1 || goal > 99) {
      $("#goal-input").setCustomValidity("Choose a whole number between 1 and 99.");
      $("#goal-input").reportValidity();
      return;
    }
    $("#goal-input").setCustomValidity("");
    state.goal = goal;
    goalDialog.close();
    render();
    showToast(`Daily goal updated to ${goal}.`);
  });

  $("#log-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    state.entries = state.entries.filter((entry) => entry.id !== button.dataset.delete);
    render();
    showToast("Contribution removed.");
  });
  $("#contribution-dialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  goalDialog.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  render();
})();
