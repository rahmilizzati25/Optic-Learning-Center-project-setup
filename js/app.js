(function () {
  "use strict";

  const state = {
    lessons: [],
    glossary: [],
    questions: [],
    selectedMode: "practice",
    session: [],
    questionIndex: 0,
    selectedAnswer: null,
    answeredCurrent: false,
    sessionCorrect: 0
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function announce(message) {
    const status = $("#app-status");
    if (status) status.textContent = message;
  }

  function showView(name) {
    const target = document.getElementById(`view-${name}`);
    if (!target) return;

    $$(".view").forEach((view) => {
      const active = view === target;
      view.classList.toggle("active", active);
      view.hidden = !active;
    });

    $$(".nav-link").forEach((button) => {
      const active = button.dataset.view === name;
      button.classList.toggle("active", active);

      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });

    $("#main-nav")?.classList.remove("open");
    $("#menu-toggle")?.setAttribute("aria-expanded", "false");

    if (name === "progress") renderProgress();
    if (name === "dashboard") renderDashboard();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderModuleCard(lesson) {
    return `
      <button class="module-card" type="button" data-open-lesson="${escapeHTML(lesson.id)}">
        <span class="module-number">${String(lesson.number).padStart(2, "0")}</span>
        <strong>${escapeHTML(lesson.title)}</strong>
        <span>${escapeHTML(lesson.summary)}</span>
      </button>`;
  }

  function renderModuleRow(lesson) {
    return `
      <article class="module-row">
        <span class="module-number">${String(lesson.number).padStart(2, "0")}</span>
        <div>
          <h2>${escapeHTML(lesson.title)}</h2>
          <p>${escapeHTML(lesson.summary)}</p>
        </div>
        <button class="module-open" type="button" data-open-lesson="${escapeHTML(lesson.id)}">
          Buka materi
        </button>
      </article>`;
  }

  function renderDashboard() {
    const container = $("#dashboard-modules");
    if (!container) return;

    container.innerHTML = state.lessons.length
      ? state.lessons.slice(0, 6).map(renderModuleCard).join("")
      : '<p class="empty-note">Materi belum dapat dimuat.</p>';

    updateDashboardStats();
  }

  function renderLessonList() {
    const container = $("#lesson-list");
    if (!container) return;

    container.innerHTML = state.lessons.length
      ? state.lessons.map(renderModuleRow).join("")
      : '<p class="empty-note">Materi belum dapat dimuat.</p>';
  }

  function openLesson(id) {
    const lesson = state.lessons.find((item) => item.id === id);
    const detail = $("#lesson-detail");

    if (!lesson || !detail) return;

    const renderBlock = (block) => {
      if (block.type === "heading") {
        const level = Math.min(4, Math.max(3, Number(block.level) || 3));
        return `<h${level}>${escapeHTML(block.text)}</h${level}>`;
      }

      if (block.type === "paragraph") {
        return `<p>${escapeHTML(block.text)}</p>`;
      }

      if (block.type === "image") {
        return `
          <figure class="lesson-figure">
            <img
              class="lesson-content-image"
              src="${escapeHTML(block.src)}"
              alt="${escapeHTML(block.alt || "")}"
              loading="lazy"
            >
            ${block.caption
              ? `<figcaption>${escapeHTML(block.caption)}</figcaption>`
              : ""}
          </figure>`;
      }

      if (block.type === "list") {
        return `
          <ul>
            ${(block.items || []).map((item) => `<li>${escapeHTML(item)}</li>`).join("")}
          </ul>`;
      }

      if (block.type === "table") {
        return `
          <div class="lesson-table-wrap">
            <table class="lesson-content-table">
              ${block.headers?.length
                ? `<thead><tr>${block.headers.map((cell) => `<th>${escapeHTML(cell)}</th>`).join("")}</tr></thead>`
                : ""}
              <tbody>
                ${(block.rows || []).map((row) =>
                  `<tr>${row.map((cell) => `<td>${escapeHTML(cell)}</td>`).join("")}</tr>`
                ).join("")}
              </tbody>
            </table>
          </div>`;
      }

      if (block.type === "callout") {
        return `
          <aside class="lesson-callout">
            ${block.title ? `<strong>${escapeHTML(block.title)}</strong>` : ""}
            <p>${escapeHTML(block.text)}</p>
          </aside>`;
      }

      return "";
    };

    const content = Array.isArray(lesson.sections)
      ? lesson.sections.map(renderBlock).join("")
      : `
          <h3>Poin penting</h3>
          <ul>
            ${(lesson.points || []).map((point) => `<li>${escapeHTML(point)}</li>`).join("")}
          </ul>
          <div class="lesson-example">
            <strong>Contoh sederhana</strong>
            <span>${escapeHTML(lesson.example || "")}</span>
          </div>
          <h3>Catatan penting</h3>
          <p>${escapeHTML(lesson.caution || "")}</p>`;

    detail.innerHTML = `
      <p class="eyebrow">MODUL ${String(lesson.number).padStart(2, "0")}</p>
      <h2>${escapeHTML(lesson.title)}</h2>
      ${lesson.intro ? `<p>${escapeHTML(lesson.intro)}</p>` : ""}
      <div class="lesson-content">${content}</div>
      <div class="button-row">
        <button
          class="button button-primary"
          type="button"
          data-practice-module="${escapeHTML(lesson.id)}"
        >
          Latihan modul ini
        </button>
        <button class="button button-secondary" type="button" data-close-lesson>
          Tutup materi
        </button>
      </div>
    `;

    detail.hidden = false;
    detail.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderGlossary(searchTerm = "") {
    const container = $("#glossary-list");
    if (!container) return;

    const normalized = searchTerm.trim().toLocaleLowerCase("id");
    const matches = state.glossary.filter((item) => {
      const searchable = `${item.term} ${item.category} ${item.definition}`
        .toLocaleLowerCase("id");
      return searchable.includes(normalized);
    });

    container.innerHTML = matches.length
      ? matches.map((item) => `
          <article class="glossary-card">
            <h2>${escapeHTML(item.term)}</h2>
            <p>${escapeHTML(item.definition)}</p>
            <span class="glossary-category">${escapeHTML(item.category)}</span>
          </article>`).join("")
      : '<p class="empty-note">Istilah tidak ditemukan. Coba kata lain.</p>';
  }

  function getProgress() {
    return window.OLStorage
      ? window.OLStorage.load()
      : { answered: 0, correct: 0, mistakes: {}, moduleStats: {}, history: [] };
  }

  function accuracyOf(answered, correct) {
    if (!answered) return "—";
    return `${Math.round((correct / answered) * 100)}%`;
  }

  function reviewCount(progress) {
    return Object.values(progress.mistakes || {})
      .filter((count) => Number(count) >= 1).length;
  }

  function updateDashboardStats() {
    const progress = getProgress();

    if ($("#stat-answered")) $("#stat-answered").textContent = progress.answered || 0;
    if ($("#stat-accuracy")) {
      $("#stat-accuracy").textContent =
        accuracyOf(progress.answered || 0, progress.correct || 0);
    }
    if ($("#stat-review")) $("#stat-review").textContent = reviewCount(progress);
  }

  function renderProgress() {
    const progress = getProgress();
    const answered = progress.answered || 0;
    const correct = progress.correct || 0;

    if ($("#progress-answered")) $("#progress-answered").textContent = answered;
    if ($("#progress-correct")) $("#progress-correct").textContent = correct;
    if ($("#progress-accuracy")) {
      $("#progress-accuracy").textContent = accuracyOf(answered, correct);
    }

    const container = $("#module-analysis");
    if (!container) return;

    const stats = progress.moduleStats || {};
    const rows = state.lessons
      .map((lesson) => {
        const moduleStats = stats[lesson.id];
        if (!moduleStats || !moduleStats.answered) return null;

        return {
          lesson,
          answered: moduleStats.answered,
          percent: Math.round((moduleStats.correct / moduleStats.answered) * 100)
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.percent - b.percent);

    container.innerHTML = rows.length
      ? rows.map(({ lesson, percent, answered: count }) => `
          <div class="analysis-row">
            <span>${escapeHTML(lesson.title)} <small>(${count})</small></span>
            <div class="analysis-track" aria-label="Akurasi ${percent}%">
              <div class="analysis-fill" style="width:${percent}%"></div>
            </div>
            <strong>${percent}%</strong>
          </div>`).join("")
      : '<p class="muted-copy">Belum ada data latihan. Analisis per modul akan muncul setelah menjawab soal.</p>';

    const priority = $("#next-priority");
    if (priority) {
      priority.textContent = rows.length
        ? `Prioritas latihan berikutnya: ${rows[0].lesson.title}. Ini saran berdasarkan latihan yang tercatat, bukan penilaian kemampuan Anda.`
        : "Prioritas latihan akan ditampilkan setelah ada hasil latihan.";
    }

    updateDashboardStats();
  }

  function fillModuleSelect() {
    const select = $("#practice-module");
    if (!select) return;

    select.innerHTML =
      '<option value="all">Semua modul — latihan acak</option>' +
      state.lessons.map((lesson) =>
        `<option value="${escapeHTML(lesson.id)}">${String(lesson.number).padStart(2, "0")} — ${escapeHTML(lesson.title)}</option>`
      ).join("");
  }

  function shuffled(items) {
    const copy = items.slice();

    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }

    return copy;
  }

  function chooseQuestions() {
    const moduleId = $("#practice-module")?.value || "all";
    const progress = getProgress();
    let pool = state.questions.slice();

    if (moduleId !== "all") {
      pool = pool.filter((question) => question.moduleId === moduleId);
    }

    if (state.selectedMode === "mistakes") {
      const mistakeIds = new Set(
        Object.entries(progress.mistakes || {})
          .filter(([, count]) => Number(count) > 0)
          .map(([questionId]) => questionId)
      );
      pool = pool.filter((question) => mistakeIds.has(question.id));
    } else if (state.selectedMode === "manager") {
      pool = pool.filter((question) => question.category === "simulasi-kerja");
    } else if (state.selectedMode === "quick") {
      const quickPool = pool.filter((question) =>
        ["angka", "perhitungan"].includes(question.category)
      );
      if (quickPool.length) pool = quickPool;
    }

    return shuffled(pool);
  }

  function startPractice() {
    const panel = $("#quiz-panel");
    const setup = $("#practice-setup");
  
    if (!panel || !setup) return;
  
    const selected = chooseQuestions();
  
    if (!selected.length) {
      setup.hidden = false;
      panel.hidden = false;
  
      panel.innerHTML = `
        <p class="eyebrow">Ulangi kesalahan</p>
        <h2>Belum ada soal untuk pilihan ini</h2>
        <p class="muted-copy">
          Saat ini tidak ada soal yang masih tercatat salah.
          Pilih mode latihan biasa atau pilih materi lain untuk terus belajar.
        </p>
        <button class="button button-secondary" type="button"
          data-back-to-setup>
          Kembali ke pilihan latihan
        </button>`;
  
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      announce("Belum ada soal yang perlu diulang.");
      return;
    }
  
    state.session = selected;
    state.questionIndex = 0;
    state.selectedAnswer = null;
    state.answeredCurrent = false;
    state.sessionCorrect = 0;
  
    setup.hidden = true;
    panel.hidden = false;
    renderQuestion();
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    announce(`${selected.length} soal siap dilatih.`);
  }

  function getQuestionGoal(question) {
    const goals = {
      angka: "memahami arti 0.25 sebagai seperempat, 0.50 sebagai setengah, 0.75 sebagai tiga perempat, dan 1.00 sebagai satu penuh",
      perhitungan: "menghitung perubahan atau selisih ukuran dengan tangga seperempat",
      konsep: "memahami istilah optik menggunakan contoh sederhana",
      resep: "membaca kolom resep serta memeriksa mata, SPH, CYL, AXIS, dan angka dengan teliti",
      produk: "memahami serta menjelaskan pilihan lensa dengan bahasa yang jujur",
      "simulasi-kerja":
        "menanggapi situasi toko dengan tenang dan mengetahui kapan meminta bantuan profesional"
    };
  
    return goals[question.category]
      || "memahami konsep optik dan menerapkannya dengan teliti";
  }

  function renderQuestion() {
    const panel = $("#quiz-panel");
    const question = state.session[state.questionIndex];

    if (!question) {
      renderSessionSummary();
      return;
    }

    state.selectedAnswer = null;
    state.answeredCurrent = false;

    const number = state.questionIndex + 1;
    const total = state.session.length;
    const progressPercent = Math.round((state.questionIndex / total) * 100);
    const choices = question.options.map((option) => `
      <button
        class="answer-option"
        type="button"
        data-option="${escapeHTML(option.id)}"
        aria-pressed="false"
      >${escapeHTML(option.text)}</button>`).join("");

    const helpText = state.selectedMode === "exam"
      ? "Mode ujian: pilih jawaban dahulu. Pembahasan akan muncul setelah diperiksa."
      : "Tidak perlu terburu-buru. Pilih jawaban yang menurut Anda paling tepat.";

    panel.innerHTML = `
      <div class="quiz-topline">
        <span>Soal ${number} dari ${total}</span>
        <span>${escapeHTML(question.difficulty.toUpperCase())}</span>
      </div>
      <div class="quiz-progress-track" aria-label="Progres soal">
        <div class="quiz-progress-fill" style="width:${progressPercent}%"></div>
      </div>
      <p class="eyebrow">${escapeHTML(getModuleTitle(question.moduleId))}</p>
      <h2 class="quiz-question">${escapeHTML(question.question)}</h2>
      <p class="quiz-goal">
      <strong>Tujuan latihan:</strong>
      ${escapeHTML(getQuestionGoal(question))}
      </p>
      <p class="quiz-help">${helpText}</p>
      <div class="answer-list">${choices}</div>
      <div class="quiz-actions">
        <button class="button button-primary" type="button" data-check-answer>
          Periksa jawaban
        </button>
      </div>
      <div class="quiz-feedback" id="quiz-feedback" aria-live="polite"></div>`;
  }

  function getModuleTitle(moduleId) {
    const lesson = state.lessons.find((item) => item.id === moduleId);
    return lesson ? lesson.title : "Latihan optik";
  }

  function checkAnswer() {
    if (state.answeredCurrent) return;

    if (!state.selectedAnswer) {
      announce("Pilih salah satu jawaban terlebih dahulu.");
      $("#quiz-feedback").innerHTML =
        '<p class="feedback-neutral">Silakan pilih jawaban. Anda boleh berpikir dengan tenang.</p>';
      return;
    }

    const question = state.session[state.questionIndex];
    const isCorrect = state.selectedAnswer === question.correctAnswer;
    state.answeredCurrent = true;

    if (isCorrect) state.sessionCorrect += 1;

    if (window.OLStorage) {
      window.OLStorage.recordAnswer(question, isCorrect);
    }

    $$(".answer-option", $("#quiz-panel")).forEach((button) => {
      button.disabled = true;
      button.classList.remove("chosen");

      if (button.dataset.option === question.correctAnswer) {
        button.classList.add("answer-correct");
      } else if (button.dataset.option === state.selectedAnswer && !isCorrect) {
        button.classList.add("answer-incorrect");
      }
    });

    renderFeedback(question, isCorrect);
    updateDashboardStats();
  }

  function renderFeedback(question, isCorrect) {
    const feedback = $("#quiz-feedback");
    const chosenOption = question.options.find(
      (option) => option.id === state.selectedAnswer
    );
    const correctOption = question.options.find(
      (option) => option.id === question.correctAnswer
    );

    const heading = isCorrect
      ? "Benar — mari lihat alasannya."
      : "Tidak apa-apa, kita pelajari bersama.";

    const introduction = isCorrect
      ? "Jawaban Anda tepat."
      : `Anda memilih “${escapeHTML(chosenOption?.text || "")}”. Jawaban yang tepat adalah “${escapeHTML(correctOption?.text || "")}”.`;

    const selectedReason = question.whyOptions?.[state.selectedAnswer];
    const wrongReason = !isCorrect && selectedReason
      ? `<p><strong>Mengapa pilihan itu belum tepat:</strong> ${escapeHTML(selectedReason)}</p>`
      : "";

    const steps = (question.steps || []).length
      ? `<ol class="answer-steps">${question.steps.map((step) =>
          `<li>${escapeHTML(step)}</li>`).join("")}</ol>`
      : "";

    const tip = question.tip
      ? `<p class="answer-tip"><strong>Tips:</strong> ${escapeHTML(question.tip)}</p>`
      : "";

    feedback.innerHTML = `
      <div class="feedback-card ${isCorrect ? "feedback-success" : "feedback-gentle"}">
        <h3>${heading}</h3>
        <p>${introduction}</p>
        ${wrongReason}
        <p>${escapeHTML(question.explanation)}</p>
        ${steps}
        ${tip}
        <div class="quiz-actions">
          <button class="button button-primary" type="button" data-next-question>
            ${state.questionIndex + 1 < state.session.length ? "Soal berikutnya" : "Lihat hasil"}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>`;

    announce(isCorrect ? "Jawaban benar." : "Jawaban belum tepat. Pembahasan ditampilkan.");
    feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderSessionSummary() {
    const panel = $("#quiz-panel");
    const total = state.session.length;
    const percent = total ? Math.round((state.sessionCorrect / total) * 100) : 0;

    panel.innerHTML = `
      <p class="eyebrow">SESI SELESAI</p>
      <h2>Latihan selesai. Terima kasih sudah mencoba.</h2>
      <p class="session-score">${state.sessionCorrect} dari ${total} benar (${percent}%).</p>
      <p class="muted-copy">
        Hasil ini adalah catatan untuk membantu menentukan latihan berikutnya,
        bukan penilaian kemampuan Anda.
      </p>
      <div class="button-row">
        <button class="button button-primary" type="button" data-restart-practice>
          Latihan lagi
        </button>
        <button class="button button-secondary" type="button" data-back-to-setup>
          Pilih mode lain
        </button>
      </div>`;

    renderProgress();
    announce(`Sesi selesai. ${state.sessionCorrect} dari ${total} jawaban benar.`);
  }

  async function loadJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Tidak dapat memuat ${path}`);
    return response.json();
  }

  function setupNavigation() {
    document.addEventListener("click", (event) => {
      const viewButton = event.target.closest("[data-view]");
      if (viewButton) {
        event.preventDefault();
        showView(viewButton.dataset.view);
        return;
      }

      const lessonButton = event.target.closest("[data-open-lesson]");
      if (lessonButton) {
        openLesson(lessonButton.dataset.openLesson);
        return;
      }

      if (event.target.closest("[data-close-lesson]")) {
        $("#lesson-detail").hidden = true;
        return;
      }

      const practiceButton = event.target.closest("[data-practice-module]");
      if (practiceButton) {
        showView("practice");
        $("#practice-module").value = practiceButton.dataset.practiceModule;
        $("#quiz-panel").hidden = true;
        $("#practice-setup").hidden = false;
        announce("Modul latihan dipilih.");
        return;
      }

      const optionButton = event.target.closest("[data-option]");
      if (optionButton && !optionButton.disabled) {
        state.selectedAnswer = optionButton.dataset.option;

        $$(".answer-option", $("#quiz-panel")).forEach((button) => {
          const selected = button === optionButton;
          button.classList.toggle("chosen", selected);
          button.setAttribute("aria-pressed", String(selected));
        });
        return;
      }

      if (event.target.closest("[data-check-answer]")) {
        checkAnswer();
        return;
      }

      if (event.target.closest("[data-next-question]")) {
        state.questionIndex += 1;
        renderQuestion();
        return;
      }

      if (event.target.closest("[data-back-to-setup]")) {
        $("#quiz-panel").hidden = true;
        $("#practice-setup").hidden = false;
        return;
      }

      if (event.target.closest("[data-restart-practice]")) {
        startPractice();
      }
    });

    $("#menu-toggle")?.addEventListener("click", () => {
      const nav = $("#main-nav");
      const open = nav.classList.toggle("open");
      $("#menu-toggle").setAttribute("aria-expanded", String(open));
    });

    $("#glossary-search")?.addEventListener("input", (event) => {
      renderGlossary(event.target.value);
    });

    $$(".mode-card").forEach((button) => {
      button.addEventListener("click", () => {
        state.selectedMode = button.dataset.mode;
        $$(".mode-card").forEach((card) => {
          card.classList.toggle("selected", card === button);
        });
      });
    });

    $("#start-practice")?.addEventListener("click", startPractice);
  }

  function setupProgressTools() {
    $("#export-progress")?.addEventListener("click", () => {
      const progress = getProgress();
      const blob = new Blob([JSON.stringify(progress, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "optic-learning-center-progress.json";
      link.click();
      URL.revokeObjectURL(url);
      $("#data-message").textContent = "File progres berhasil diekspor.";
    });

    $("#import-progress")?.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        const value = JSON.parse(await file.text());
        window.OLStorage.importProgress(value);
        renderProgress();
        $("#data-message").textContent = "Progres berhasil diimpor.";
      } catch (error) {
        $("#data-message").textContent =
          error.message || "File progres tidak dapat diimpor.";
      } finally {
        event.target.value = "";
      }
    });

    $("#reset-progress")?.addEventListener("click", () => {
      if (!window.confirm("Hapus semua progres yang tersimpan di perangkat ini?")) return;

      window.OLStorage.reset();
      renderProgress();
      $("#data-message").textContent = "Progres pada perangkat ini sudah dihapus.";
    });
  }

  async function init() {
    setupNavigation();
    setupProgressTools();

    try {
      const [lessons, glossary, questions] = await Promise.all([
        loadJSON("data/lessons.json"),
        loadJSON("data/glossary.json"),
        loadJSON("data/questions.json")
      ]);

      state.lessons = Array.isArray(lessons) ? lessons : [];
      state.glossary = Array.isArray(glossary) ? glossary : [];
      state.questions = Array.isArray(questions) ? questions : [];

      renderDashboard();
      renderLessonList();
      renderGlossary();
      fillModuleSelect();
      renderProgress();

      if (!state.questions.length) {
        announce("Bank soal kosong. Periksa isi data/questions.json.");
      }
    } catch (error) {
      console.error(error);
      $("#dashboard-modules").innerHTML =
        '<p class="empty-note">Data tidak termuat. Pastikan folder data lengkap dan buka dengan Live Server.</p>';
      $("#lesson-list").innerHTML =
        '<p class="empty-note">Data materi tidak dapat dimuat.</p>';
      $("#glossary-list").innerHTML =
        '<p class="empty-note">Data buku saku tidak dapat dimuat.</p>';
      announce("Data belum dapat dimuat. Periksa nama file dan jalankan dengan Live Server.");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();