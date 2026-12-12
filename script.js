const GRADE_LABELS = {
  4: "A",
  3.75: "A-",
  3.5: "B+",
  3: "B",
  2.75: "B-",
  2.5: "C+",
  2: "C",
  1.5: "D",
  0: "F"
};

function calculateCgpa(courses) {
  const validCourses = courses.filter((course) =>
    Number.isFinite(course.credits) &&
    course.credits > 0 &&
    Number.isFinite(course.gradePoints) &&
    course.gradePoints >= 0
  );

  const totalCredits = validCourses.reduce((sum, course) => sum + course.credits, 0);
  const gradePoints = validCourses.reduce(
    (sum, course) => sum + course.credits * course.gradePoints,
    0
  );

  return {
    cgpa: totalCredits === 0 ? 0 : gradePoints / totalCredits,
    totalCredits,
    gradePoints,
    courseCount: validCourses.length
  };
}

function getInsight(cgpa, hasRecord = false) {
  if (!hasRecord) {
    return {
      title: "Add a course to begin",
      copy: "Your GPA is a credit-weighted mean. Add course credits and grade points to see exactly how each result contributes."
    };
  }

  if (cgpa === 0) {
    return {
      title: "Your current average is 0.00",
      copy: "A zero-grade-point course still contributes its credits to the denominator. The weighted average will change as more grades are added."
    };
  }

  if (cgpa >= 3.5) {
    return {
      title: "Excellent academic trajectory",
      copy: "This is a strong result on the 4.0 scale. Mathematically, it is a weighted mean: each course contributes in proportion to its credits."
    };
  }

  if (cgpa >= 2.5) {
    return {
      title: "Solid and stable progress",
      copy: "Your cumulative result combines course grade points with credit-based weights. Improving a higher-credit course has more effect on the average."
    };
  }

  if (cgpa >= 2) {
    return {
      title: "Progress with room to improve",
      copy: "A cumulative average includes all completed credits. New grades change it according to their weight; use the planner to estimate a realistic target."
    };
  }

  return {
    title: "Recovery is measurable",
    copy: "CGPA summarizes the whole record as a weighted mean, not a fixed verdict. Strong future grades can change the aggregate—see the goal planner for the required average."
  };
}

function isPlainFileEnvironment() {
  return typeof document !== "undefined";
}

if (isPlainFileEnvironment()) {
  const courseList = document.querySelector("#course-list");
  const courseTemplate = document.querySelector("#course-template");
  const addCourseButton = document.querySelector("#add-course-button");
  const calculateButton = document.querySelector("#calculate-button");
  const resetButton = document.querySelector("#reset-button");
  const validationMessage = document.querySelector("#validation-message");
  const cgpaScore = document.querySelector("#cgpa-score");
  const scoreLabel = document.querySelector("#score-label");
  const totalCredits = document.querySelector("#total-credits");
  const totalPoints = document.querySelector("#total-points");
  const courseCount = document.querySelector("#course-count");
  const courseEmptyState = document.querySelector("#course-empty-state");
  const previousCgpa = document.querySelector("#previous-cgpa");
  const previousCredits = document.querySelector("#previous-credits");
  const modeButtons = document.querySelectorAll(".mode-button");
  const gauge = document.querySelector(".gauge");
  const openChatButton = document.querySelector("#open-chat-button");
  const closeChatButton = document.querySelector("#close-chat-button");
  const performanceTitle = document.querySelector("#performance-title");
  const performanceCopy = document.querySelector("#performance-copy");
  const chatPanel = document.querySelector("#chat-panel");
  const chatMessages = document.querySelector("#chat-messages");
  const chatForm = document.querySelector("#chat-form");
  const chatInput = document.querySelector("#chat-input");
  const chatStatus = document.querySelector("#chat-status");
  const chatSendButton = document.querySelector("#chat-send-button");
  const targetCgpa = document.querySelector("#target-cgpa");
  const futureCredits = document.querySelector("#future-credits");
  const requiredGpa = document.querySelector("#required-gpa");
  const goalResultLabel = document.querySelector("#goal-result-label");
  const goalResultCopy = document.querySelector("#goal-result-copy");
  const sidebarLinks = document.querySelectorAll(".sidebar-link[data-section]");
  const chatHistory = [];
  let calculationMode = "cgpa";

  function addChatMessage(role, content) {
    const message = document.createElement("div");
    message.className = `chat-message ${role}`;
    message.textContent = content;
    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return message;
  }

  function setChatOpen(open) {
    chatPanel.hidden = !open;
    chatPanel.setAttribute("aria-hidden", String(!open));
    openChatButton.setAttribute("aria-expanded", String(open));
    if (open) {
      chatInput.focus();
    } else {
      openChatButton.focus();
    }
  }

  function submitPrompt(prompt) {
    chatInput.value = prompt;
    setChatOpen(true);
    chatInput.focus();
  }

  openChatButton.addEventListener("click", () => setChatOpen(true));
  closeChatButton.addEventListener("click", () => setChatOpen(false));
  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => submitPrompt(button.dataset.prompt));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !chatPanel.hidden) setChatOpen(false);
  });
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!chatSendButton.disabled) chatForm.requestSubmit();
    }
  });
  addChatMessage("assistant", "Welcome. Ask me about a definition, theorem, proof, real-world application, or your GPA calculation. I’ll state assumptions and work through the reasoning.");

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = chatInput.value.trim();
    if (!content || chatSendButton.disabled) return;

    chatHistory.push({ role: "user", content });
    const userMessage = addChatMessage("user", content);
    chatInput.value = "";
    chatStatus.textContent = "Thinking...";
    chatSendButton.disabled = true;
    chatInput.disabled = true;

    try {
      const recentMessages = chatHistory.slice(-10);
      if (recentMessages[0] && recentMessages[0].role === "assistant") recentMessages.shift();
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: recentMessages })
      });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        if (response.status === 403 || response.status === 404 || response.status === 501) {
          throw new Error("Chat is unavailable on this static preview. Run the project with Vercel (vercel dev) and configure OPENAI_API_KEY to get AI answers.");
        }
        throw new Error(`The tutor service returned an unexpected response (HTTP ${response.status}). Please try again or check the server setup.`);
      }
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("The tutor returned an unreadable response.");
      }
      if (!response.ok) throw new Error(data.error || "The tutor could not respond.");
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The tutor returned an empty answer. Please try asking again.");
      }
      chatHistory.push({ role: "assistant", content: data.reply });
      addChatMessage("assistant", data.reply);
      chatStatus.textContent = "";
    } catch (error) {
      chatHistory.pop();
      userMessage.remove();
      chatInput.value = content;
      chatStatus.textContent = error instanceof TypeError
        ? "Could not connect to the tutor. Check your connection and make sure the AI service is running."
        : error.message || "Unable to reach the AI tutor. Please try again.";
    } finally {
      chatSendButton.disabled = false;
      chatInput.disabled = false;
      chatInput.focus();
    }
  });

  function createCourse(course = {}) {
    const fragment = courseTemplate.content.cloneNode(true);
    const row = fragment.querySelector(".course-row");
    const nameInput = fragment.querySelector(".course-name");
    const creditsInput = fragment.querySelector(".course-credits");
    const gradeSelect = fragment.querySelector(".course-grade");
    const removeButton = fragment.querySelector(".remove-button");

    nameInput.value = course.name || "";
    creditsInput.value = course.credits || 3;
    gradeSelect.value = course.gradePoints !== undefined ? String(course.gradePoints) : "4";

    removeButton.addEventListener("click", () => {
      row.remove();
      updateEmptyState();
      updateResult();
      saveCourses();
    });

    row.addEventListener("input", () => {
      validationMessage.textContent = "";
      saveCourses();
      updateResult();
    });

    row.addEventListener("change", () => {
      validationMessage.textContent = "";
      saveCourses();
      updateResult();
    });

    courseList.appendChild(fragment);
    updateEmptyState();
    return row;
  }

  function updateEmptyState() {
    courseEmptyState.hidden = courseList.querySelectorAll(".course-row").length > 0;
  }

  function readCourses() {
    return Array.from(courseList.querySelectorAll(".course-row")).map((row) => {
      const credits = Number(row.querySelector(".course-credits").value);
      const gradePoints = Number(row.querySelector(".course-grade").value);
      return {
        name: row.querySelector(".course-name").value.trim(),
        credits,
        gradePoints
      };
    });
  }

  function updateResult() {
    const courses = readCourses();
    const current = calculateCgpa(courses);
    const oldCgpa = Math.min(Math.max(Number(previousCgpa.value) || 0, 0), 4);
    const oldCredits = Math.min(Math.max(Number(previousCredits.value) || 0, 0), 500);
    const cumulativeCredits = oldCredits + current.totalCredits;
    const cumulativeGradePoints = oldCgpa * oldCredits + current.gradePoints;
    const cumulativeCgpa = cumulativeCredits === 0 ? 0 : cumulativeGradePoints / cumulativeCredits;
    const result = calculationMode === "sgpa" ? current.cgpa : cumulativeCgpa;

    scoreLabel.textContent = calculationMode.toUpperCase();
    cgpaScore.textContent = result.toFixed(2);
    totalCredits.textContent = calculationMode === "cgpa"
      ? String(cumulativeCredits)
      : String(current.totalCredits);
    totalPoints.textContent = (calculationMode === "cgpa"
      ? cumulativeGradePoints
      : current.gradePoints).toFixed(2);
    courseCount.textContent = String(current.courseCount);

    const gaugePercent = Math.min((result / 4) * 100, 100);
    gauge.style.setProperty("--gauge-angle", `${gaugePercent}%`);
    gauge.setAttribute("aria-label", `${calculationMode.toUpperCase()}: ${result.toFixed(2)} out of 4`);
    gauge.setAttribute("aria-valuenow", result.toFixed(2));
    document.querySelector("#overview-cgpa").textContent = cumulativeCgpa.toFixed(2);
    document.querySelector("#overview-credits").textContent = String(cumulativeCredits);
    document.querySelector("#overview-courses").textContent = String(current.courseCount);

    const validGrades = courses
      .filter((course) => Number.isFinite(course.credits) && course.credits > 0 &&
        Number.isFinite(course.gradePoints) && course.gradePoints >= 0 && course.gradePoints <= 4)
      .map((course) => course.gradePoints);
    const bounds = document.querySelector("#analysis-bounds");
    bounds.textContent = validGrades.length
      ? `Your current semester grades range from ${Math.min(...validGrades).toFixed(2)} to ${Math.max(...validGrades).toFixed(2)}; its GPA is ${current.cgpa.toFixed(2)}.`
      : "Add course grades to see your current semester bound.";

    const insight = getInsight(result, current.courseCount > 0 || oldCredits > 0);
    performanceTitle.textContent = insight.title;
    performanceCopy.textContent = insight.copy;
    updateGoalPlanner(cumulativeCredits, cumulativeGradePoints);
  }

  function updateGoalPlanner(completedCredits, completedPoints) {
    const target = Number(targetCgpa.value);
    const plannedCredits = Number(futureCredits.value);
    if (targetCgpa.value.trim() === "" || futureCredits.value.trim() === "" ||
        !Number.isFinite(target) || target < 0 || target > 4 ||
        !Number.isFinite(plannedCredits) || plannedCredits < 0.5 || plannedCredits > 500) {
      requiredGpa.textContent = "—";
      goalResultLabel.textContent = "Check your inputs";
      goalResultCopy.textContent = "Enter a target from 0 to 4 and future credits from 0.5 to 500.";
      return;
    }

    const needed = (target * (completedCredits + plannedCredits) - completedPoints) / plannedCredits;
    if (needed <= 0) {
      requiredGpa.textContent = "0.00";
      goalResultLabel.textContent = "Target already within reach";
      goalResultCopy.textContent = "Your existing record is already at or above this target.";
    } else if (needed > 4 + 1e-9) {
      requiredGpa.textContent = "> 4.00";
      goalResultLabel.textContent = "Not reachable with these credits";
      goalResultCopy.textContent = "Even a 4.00 across the planned credits would not reach this target.";
    } else {
      const displayedNeeded = Math.min(needed, 4);
      requiredGpa.textContent = displayedNeeded.toFixed(2);
      goalResultLabel.textContent = "Required future GPA";
      goalResultCopy.textContent = `Average at least ${displayedNeeded.toFixed(2)} across ${plannedCredits} future credits.`;
    }
  }

  function validateCourses(courses) {
    if (courses.length === 0) {
      return "Add at least one course to calculate a CGPA.";
    }

    for (const course of courses) {
      if (!Number.isFinite(course.credits) || course.credits < 0.5 || course.credits > 30) {
        return "Each course needs a credit value between 0.5 and 30.";
      }
      if (!Number.isFinite(course.gradePoints) || course.gradePoints < 0 || course.gradePoints > 4) {
        return "Each course needs a valid grade.";
      }
    }

    return "";
  }

  function saveCourses() {
    localStorage.setItem("real-analysis-cgpa-courses", JSON.stringify(readCourses()));
  }

  function savePreviousRecord() {
    localStorage.setItem("real-analysis-cgpa-previous", JSON.stringify({
      cgpa: previousCgpa.value,
      credits: previousCredits.value,
      mode: calculationMode
    }));
  }

  function loadPreviousRecord() {
    const saved = localStorage.getItem("real-analysis-cgpa-previous");
    if (!saved) return;
    try {
      const record = JSON.parse(saved);
      if (record && typeof record === "object") {
        previousCgpa.value = String(Math.min(Math.max(Number(record.cgpa) || 0, 0), 4));
        previousCredits.value = String(Math.min(Math.max(Number(record.credits) || 0, 0), 500));
        if (record.mode === "sgpa" || record.mode === "cgpa") {
          calculationMode = record.mode;
        }
      }
    } catch {
      localStorage.removeItem("real-analysis-cgpa-previous");
    }
  }

  function loadCourses() {
    const saved = localStorage.getItem("real-analysis-cgpa-courses");
    if (!saved) return;

    try {
      const courses = JSON.parse(saved);
      if (Array.isArray(courses)) {
        courses.forEach(createCourse);
      }
    } catch {
      localStorage.removeItem("real-analysis-cgpa-courses");
    }
  }

  addCourseButton.addEventListener("click", () => {
    const row = createCourse();
    saveCourses();
    row.querySelector(".course-name").focus();
  });
  document.querySelector('[data-action="add-course"]').addEventListener("click", () => addCourseButton.click());

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      calculationMode = button.dataset.mode;
      modeButtons.forEach((item) => {
        item.classList.toggle("active", item === button);
        item.setAttribute("aria-pressed", String(item === button));
      });
      calculateButton.textContent = `Calculate ${calculationMode.toUpperCase()}`;
      savePreviousRecord();
      updateResult();
    });
  });

  previousCgpa.addEventListener("input", () => {
    savePreviousRecord();
    updateResult();
  });
  previousCredits.addEventListener("input", () => {
    savePreviousRecord();
    updateResult();
  });
  targetCgpa.addEventListener("input", () => updateResult());
  futureCredits.addEventListener("input", () => updateResult());

  calculateButton.addEventListener("click", () => {
    const courses = readCourses();
    const error = validateCourses(courses);
    validationMessage.textContent = error;
    if (!error) {
      updateResult();
      saveCourses();
    }
  });

  document.querySelector("#export-button").addEventListener("click", () => {
    const rows = [
      ["Course", "Credits", "Grade points"],
      ...readCourses().map((course) => [course.name, course.credits, course.gradePoints]),
      [],
      ["Previous CGPA", previousCgpa.value],
      ["Previous credits", previousCredits.value],
      ["Cumulative CGPA", document.querySelector("#overview-cgpa").textContent],
      ["Total credits", document.querySelector("#overview-credits").textContent]
    ];
    const csv = rows.map((row) => row.map((cell) => {
      const value = String(cell === undefined ? "" : cell);
      return `"${value.replace(/"/g, '""')}"`;
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "academic-record.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  resetButton.addEventListener("click", () => {
    localStorage.removeItem("real-analysis-cgpa-courses");
    localStorage.removeItem("real-analysis-cgpa-previous");
    courseList.replaceChildren();
    updateEmptyState();
    previousCgpa.value = "0";
    previousCredits.value = "0";
    calculationMode = "cgpa";
    modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === "cgpa"));
    calculateButton.textContent = "Calculate CGPA";
    validationMessage.textContent = "";
    updateResult();
  });

  loadPreviousRecord();
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === calculationMode);
    button.setAttribute("aria-pressed", String(button.dataset.mode === calculationMode));
  });
  calculateButton.textContent = `Calculate ${calculationMode.toUpperCase()}`;
  loadCourses();
  updateEmptyState();
  updateResult();

  const sectionNames = {
    overview: "Overview",
    calculator: "GPA calculator",
    "goal-planner": "Goal planner",
    "real-analysis": "Real analysis"
  };
  const sectionObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    sidebarLinks.forEach((link) => {
      const active = link.dataset.section === visible.target.id;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.querySelector("#current-page-label").textContent = sectionNames[visible.target.id];
  }, { rootMargin: "-15% 0px -70% 0px", threshold: [0, 0.25, 0.5] });
  document.querySelectorAll(".page-section").forEach((section) => sectionObserver.observe(section));
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateCgpa, getInsight, GRADE_LABELS };
}
