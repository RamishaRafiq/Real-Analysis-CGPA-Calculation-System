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

function getInsight(cgpa) {
  if (cgpa === 0) {
    return {
      title: "Start with a course",
      copy: "Each course contributes according to its credit weight, just as a weighted average gives more influence to larger data points."
    };
  }

  if (cgpa >= 3.5) {
    return {
      title: "Excellent academic trajectory",
      copy: "Your weighted result is strong across the record. In real-analysis terms, it behaves like an outcome consistently converging toward an upper level."
    };
  }

  if (cgpa >= 2.5) {
    return {
      title: "Solid and stable progress",
      copy: "Your result reflects consistent performance across weighted courses. Targeting stronger grades in higher-credit courses can shift the average efficiently."
    };
  }

  if (cgpa >= 2) {
    return {
    title: "Progress with room to improve",
      copy: "The cumulative average summarizes all past work. A sequence of improved course grades can gradually move this limit upward."
    };
  }

  return {
    title: "Recovery is measurable",
    copy: "CGPA is a weighted state of the whole record, not a fixed verdict. Strong results in upcoming credit-bearing courses can change the aggregate."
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
  const previousCgpa = document.querySelector("#previous-cgpa");
  const previousCredits = document.querySelector("#previous-credits");
  const modeButtons = document.querySelectorAll(".mode-button");
  const gauge = document.querySelector(".gauge");
  const performanceTitle = document.querySelector("#performance-title");
  const performanceCopy = document.querySelector("#performance-copy");
  const chatPanel = document.querySelector("#chat-panel");
  const chatMessages = document.querySelector("#chat-messages");
  const chatForm = document.querySelector("#chat-form");
  const chatInput = document.querySelector("#chat-input");
  const chatStatus = document.querySelector("#chat-status");
  const chatSendButton = document.querySelector("#chat-send-button");
  const chatHistory = [];
  let calculationMode = "cgpa";

  function addChatMessage(role, content) {
    const message = document.createElement("div");
    message.className = `chat-message ${role}`;
    message.textContent = content;
    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function setChatOpen(open) {
    chatPanel.hidden = !open;
    chatPanel.setAttribute("aria-hidden", String(!open));
    document.querySelector("#open-chat-button").setAttribute("aria-expanded", String(open));
    if (open) chatInput.focus();
  }

  document.querySelector("#open-chat-button").addEventListener("click", () => setChatOpen(true));
  document.querySelector("#close-chat-button").addEventListener("click", () => setChatOpen(false));
  addChatMessage("assistant", "Hi! I can help explain GPA calculations and real-analysis concepts like weighted means, bounds, and convergence.");

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = chatInput.value.trim();
    if (!content || chatSendButton.disabled) return;

    chatHistory.push({ role: "user", content });
    addChatMessage("user", content);
    chatInput.value = "";
    chatStatus.textContent = "Thinking...";
    chatSendButton.disabled = true;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatHistory.slice(-10) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The tutor could not respond.");
      chatHistory.push({ role: "assistant", content: data.reply });
      addChatMessage("assistant", data.reply);
      chatStatus.textContent = "";
    } catch (error) {
      chatStatus.textContent = error.message || "Unable to reach the AI tutor. Please try again.";
    } finally {
      chatSendButton.disabled = false;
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
    const current = calculateCgpa(readCourses());
    const oldCgpa = Math.min(Math.max(Number(previousCgpa.value) || 0, 0), 4);
    const oldCredits = Math.max(Number(previousCredits.value) || 0, 0);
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

    const insight = getInsight(result);
    performanceTitle.textContent = insight.title;
    performanceCopy.textContent = insight.copy;
  }

  function validateCourses(courses) {
    if (courses.length === 0) {
      return "Add at least one course to calculate a CGPA.";
    }

    for (const course of courses) {
      if (!Number.isFinite(course.credits) || course.credits < 0.5) {
        return "Each course needs a credit value of at least 0.5.";
      }
    }

    return "";
  }

  function saveCourses() {
    localStorage.setItem("real-analysis-cgpa-courses", JSON.stringify(readCourses()));
  }

  function loadCourses() {
    const saved = localStorage.getItem("real-analysis-cgpa-courses");
    if (!saved) {
      createCourse({ name: "Real Analysis", credits: 3, gradePoints: 4 });
      createCourse({ name: "", credits: 3, gradePoints: 3 });
      return;
    }

    try {
      const courses = JSON.parse(saved);
      if (Array.isArray(courses) && courses.length > 0) {
        courses.forEach(createCourse);
        return;
      }
    } catch (error) {
      localStorage.removeItem("real-analysis-cgpa-courses");
    }

    createCourse({ name: "Real Analysis", credits: 3, gradePoints: 4 });
  }

  addCourseButton.addEventListener("click", () => {
    createCourse();
    saveCourses();
  });

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      calculationMode = button.dataset.mode;
      modeButtons.forEach((item) => item.classList.toggle("active", item === button));
      calculateButton.textContent = `Calculate ${calculationMode.toUpperCase()}`;
      updateResult();
    });
  });

  previousCgpa.addEventListener("input", updateResult);
  previousCredits.addEventListener("input", updateResult);

  calculateButton.addEventListener("click", () => {
    const courses = readCourses();
    const error = validateCourses(courses);
    validationMessage.textContent = error;
    if (!error) {
      updateResult();
      saveCourses();
    }
  });

  resetButton.addEventListener("click", () => {
    localStorage.removeItem("real-analysis-cgpa-courses");
    courseList.replaceChildren();
    createCourse({ name: "Real Analysis", credits: 3, gradePoints: 4 });
    createCourse({ name: "", credits: 3, gradePoints: 3 });
    validationMessage.textContent = "";
    updateResult();
  });

  loadCourses();
  updateResult();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateCgpa, getInsight, GRADE_LABELS };
}
