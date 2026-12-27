(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".contact-status");
  const lang = document.documentElement.lang === "en" ? "en" : "es";

  const copy =
    lang === "en"
      ? {
          sending: "Sending…",
          submit: "Send message",
          sent: "Message sent. I’ll get back to you soon.",
          invalid_input:
            "Please check your name, email, and message (at least 10 characters).",
          fallback:
            "Couldn’t send right now. Please email contact@bisasmendi.dev directly.",
        }
      : {
          sending: "Enviando…",
          submit: "Enviar mensaje",
          sent: "Mensaje enviado. Te responderé pronto.",
          invalid_input:
            "Revisa tu nombre, correo y mensaje (mínimo 10 caracteres).",
          fallback:
            "No se pudo enviar ahora. Escríbeme directo a contact@bisasmendi.dev.",
        };

  let startedAt = Date.now();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = copy.sending;
    }

    if (status) {
      status.textContent = "";
      status.hidden = true;
      status.removeAttribute("data-state");
    }

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      message: String(formData.get("message") ?? ""),
      website: String(formData.get("website") ?? ""),
      startedAt,
      lang,
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok && data?.ok) {
        form.reset();
        startedAt = Date.now();
        if (status) {
          status.textContent = copy.sent;
          status.dataset.state = "success";
          status.hidden = false;
        }
      } else if (status) {
        status.textContent =
          data?.code === "invalid_input" ? copy.invalid_input : copy.fallback;
        status.dataset.state = "error";
        status.hidden = false;
      }
    } catch {
      if (status) {
        status.textContent = copy.fallback;
        status.dataset.state = "error";
        status.hidden = false;
      }
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = copy.submit;
      }
    }
  });
})();
