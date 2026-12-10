(function () {
    "use strict";
  
    let modal;
    let lastFocusedElement;
  
    function createModal() {
      if (modal) return modal;
  
      modal = document.createElement("section");
      modal.id = "ai-assistant-modal";
      modal.className = "ai-modal";
      modal.hidden = true;
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "ai-modal-title");
  
      modal.innerHTML = `
        <div class="ai-modal-backdrop" data-ai-close></div>
        <div class="ai-modal-card">
          <div class="ai-modal-heading">
            <div>
              <p class="eyebrow">ASISTEN BELAJAR</p>
              <h2 id="ai-modal-title">Tanya AI</h2>
            </div>
            <button class="ai-close-button" type="button" aria-label="Tutup" data-ai-close>
              ×
            </button>
          </div>
  
          <p class="ai-context-note" id="ai-context-note" hidden></p>
  
          <form id="ai-form">
            <label class="field-label" for="ai-question">Apa yang ingin Anda tanyakan?</label>
            <textarea
              id="ai-question"
              name="question"
              maxlength="2000"
              rows="4"
              placeholder="Contoh: Jelaskan arti SPH dengan bahasa sederhana."
              required
            ></textarea>
  
            <p class="ai-error" id="ai-error" role="alert" hidden></p>
            <div class="ai-answer" id="ai-answer" aria-live="polite" hidden></div>
  
            <div class="ai-modal-actions">
              <button class="button button-secondary" type="button" data-ai-close>
                Tutup
              </button>
              <button class="button button-primary" id="ai-submit" type="submit">
                Tanya AI
              </button>
            </div>
          </form>
  
          <p class="ai-disclaimer">
            Jawaban untuk pembelajaran umum, bukan pengganti pemeriksaan atau saran tenaga profesional.
          </p>
        </div>`;
  
      document.body.appendChild(modal);
  
      modal.addEventListener("click", (event) => {
        if (event.target.closest("[data-ai-close]")) closeAiAssistant();
      });
  
      modal.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !$("#ai-submit").disabled) {
          closeAiAssistant();
        }
  
        if (event.key === "Tab") trapFocus(event);
      });
  
      $("#ai-form").addEventListener("submit", submitQuestion);
  
      return modal;
    }
  
    function $(selector) {
      return modal.querySelector(selector);
    }
  
    function trapFocus(event) {
      const focusable = Array.from(
        modal.querySelectorAll(
          'button:not(:disabled), textarea:not(:disabled), [href], input:not(:disabled)'
        )
      ).filter((element) => !element.hidden);
  
      if (!focusable.length) return;
  
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
  
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  
    function openAiAssistant(contextText = "") {
      createModal();
      lastFocusedElement = document.activeElement;
  
      const context = String(contextText || "").trim();
      const contextNote = $("#ai-context-note");
      contextNote.textContent = context
        ? "Pertanyaan akan dibantu berdasarkan materi atau soal yang sedang dibuka."
        : "";
      contextNote.hidden = !context;
  
      $("#ai-question").value = "";
      $("#ai-answer").textContent = "";
      $("#ai-answer").hidden = true;
      $("#ai-error").textContent = "";
      $("#ai-error").hidden = true;
      $("#ai-submit").disabled = false;
      $("#ai-submit").textContent = "Tanya AI";
  
      modal.dataset.context = context;
      modal.hidden = false;
      document.body.classList.add("ai-modal-open");
      $("#ai-question").focus();
    }
  
    function closeAiAssistant() {
      if (!modal || modal.hidden) return;
  
      modal.hidden = true;
      document.body.classList.remove("ai-modal-open");
  
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    }
  
    async function submitQuestion(event) {
      event.preventDefault();
  
      const questionField = $("#ai-question");
      const submitButton = $("#ai-submit");
      const answerBox = $("#ai-answer");
      const errorBox = $("#ai-error");
      const question = questionField.value.trim();
  
      if (!question) {
        questionField.focus();
        return;
      }
  
      submitButton.disabled = true;
      submitButton.textContent = "Sedang menjawab…";
      answerBox.textContent = "";
      answerBox.hidden = true;
      errorBox.textContent = "";
      errorBox.hidden = true;
  
      try {
        const response = await fetch("/.netlify/functions/tanya", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            context: modal.dataset.context || ""
          })
        });
  
        const result = await response.json().catch(() => ({}));
  
        if (!response.ok) {
          throw new Error(result.error || `Permintaan gagal (HTTP ${response.status}).`);
        }
  
        answerBox.textContent = result.answer || "AI belum memberikan jawaban.";
        answerBox.hidden = false;
      } catch (error) {
        errorBox.textContent =
          error.message || "Terjadi kesalahan. Silakan coba lagi.";
        errorBox.hidden = false;
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Kirim pertanyaan";
      }
    }
  
    window.openAiAssistant = openAiAssistant;
    window.closeAiAssistant = closeAiAssistant;
  
    document.addEventListener("DOMContentLoaded", () => {
      document.getElementById("open-ai-assistant")?.addEventListener("click", () => {
        openAiAssistant("");
      });
    });
  })();