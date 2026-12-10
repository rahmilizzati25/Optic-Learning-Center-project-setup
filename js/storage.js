(function () {
  "use strict";

  const STORAGE_KEY = "optic-learning-center-progress-v1";

  function emptyProgress() {
    return {
      version: 1,
      answered: 0,
      correct: 0,
      history: [],
      mistakes: {},
      moduleStats: {},
      updatedAt: new Date().toISOString()
    };
  }

  function isValidProgress(value) {
    return value &&
      typeof value === "object" &&
      value.version === 1 &&
      Number.isFinite(value.answered) &&
      Number.isFinite(value.correct) &&
      Array.isArray(value.history) &&
      value.mistakes &&
      typeof value.mistakes === "object" &&
      value.moduleStats &&
      typeof value.moduleStats === "object";
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyProgress();

      const parsed = JSON.parse(raw);
      return isValidProgress(parsed) ? parsed : emptyProgress();
    } catch (error) {
      console.warn("Progres tidak dapat dibaca dari penyimpanan lokal.", error);
      return emptyProgress();
    }
  }

  function save(progress) {
    try {
      progress.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      return true;
    } catch (error) {
      console.error("Progres tidak dapat disimpan.", error);
      return false;
    }
  }

  function recordAnswer(question, isCorrect) {
    const progress = load();
    const moduleId = String(question.moduleId || question.module || "umum");
    const questionId = String(question.id || "tanpa-id");

    progress.answered += 1;
    if (isCorrect) progress.correct += 1;

    if (!progress.moduleStats[moduleId]) {
      progress.moduleStats[moduleId] = { answered: 0, correct: 0 };
    }

    progress.moduleStats[moduleId].answered += 1;
    if (isCorrect) progress.moduleStats[moduleId].correct += 1;

    if (!isCorrect) {
      progress.mistakes[questionId] = (progress.mistakes[questionId] || 0) + 1;
    } else if (progress.mistakes[questionId]) {
      progress.mistakes[questionId] = 0;
    }

    progress.history.push({
      questionId,
      moduleId,
      correct: Boolean(isCorrect),
      date: new Date().toISOString()
    });

    // Simpan catatan terbaru saja agar LocalStorage tetap ringan.
    if (progress.history.length > 2000) {
      progress.history = progress.history.slice(-2000);
    }

    save(progress);
    return progress;
  }

  function importProgress(value) {
    if (!isValidProgress(value)) {
      throw new Error("Format progres tidak sesuai atau file rusak.");
    }

    const safeProgress = {
      version: 1,
      answered: Math.max(0, Math.floor(value.answered)),
      correct: Math.max(0, Math.min(Math.floor(value.correct), Math.floor(value.answered))),
      history: value.history.slice(-2000),
      mistakes: value.mistakes,
      moduleStats: value.moduleStats,
      updatedAt: new Date().toISOString()
    };

    if (!save(safeProgress)) {
      throw new Error("Browser tidak dapat menyimpan progres.");
    }

    return safeProgress;
  }

  window.OLStorage = {
    key: STORAGE_KEY,
    load,
    save,
    recordAnswer,
    importProgress,
    reset: function () {
      localStorage.removeItem(STORAGE_KEY);
      return emptyProgress();
    }
  };
})();