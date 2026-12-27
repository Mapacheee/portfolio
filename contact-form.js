(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".contact-status");
  const fields = ["name", "email", "message"]
    .map((name) => form.elements.namedItem(name))
    .filter((el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement);
  const lang = document.documentElement.lang === "en" ? "en" : "es";

  const copy =
    lang === "en"
      ? {
          sending: "Sending…",
          submit: "Send message",
          sent: "Message sent. I’ll get back to you soon.",
          name_required: "Please enter your name.",
          name_short: "Use at least 2 characters.",
          email_required: "Enter your email so I can reply.",
          email_invalid: "Enter a valid email (e.g. you@example.com).",
          message_required: "Write a message before sending.",
          message_short: (missing) =>
            `Write at least 10 characters (${missing} more to go).`,
          invalid_input:
            "Please check your name, email, and message (at least 10 characters).",
          fallback:
            "Couldn’t send right now. Please email contact@bisasmendi.dev directly.",
        }
      : {
          sending: "Enviando…",
          submit: "Enviar mensaje",
          sent: "Mensaje enviado. Te responderé pronto.",
          name_required: "Escribe tu nombre.",
          name_short: "Usa al menos 2 caracteres.",
          email_required: "Escribe tu correo para poder responderte.",
          email_invalid: "Ingresa un correo válido (ej. tu@correo.com).",
          message_required: "Escribe un mensaje antes de enviar.",
          message_short: (missing) =>
            `Escribe al menos 10 caracteres (te ${missing === 1 ? "falta 1" : `faltan ${missing}`}).`,
          invalid_input:
            "Revisa tu nombre, correo y mensaje (mínimo 10 caracteres).",
          fallback:
            "No se pudo enviar ahora. Escríbeme directo a contact@bisasmendi.dev.",
        };

  let startedAt = Date.now();

  function getErrorElement(input) {
    const id = input.getAttribute("aria-describedby");
    return id ? document.getElementById(id) : null;
  }

  function validateField(input) {
    const value = input.value.trim();

    if (input.name === "name") {
      if (!value) return copy.name_required;
      if (value.length < 2) return copy.name_short;
      return "";
    }

    if (input.name === "email") {
      if (!value) return copy.email_required;
      if (!EMAIL_PATTERN.test(value)) return copy.email_invalid;
      return "";
    }

    if (input.name === "message") {
      if (!value) return copy.message_required;
      if (value.length < 10) return copy.message_short(10 - value.length);
      return "";
    }

    return "";
  }

  function setFieldError(input, message) {
    const errorEl = getErrorElement(input);
    if (errorEl) errorEl.textContent = message;

    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }

  function clearStatus() {
    if (!status) return;
    status.textContent = "";
    status.hidden = true;
    status.removeAttribute("data-state");
  }

  for (const field of fields) {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") {
        setFieldError(field, validateField(field));
      }
      if (status?.dataset.state === "error") {
        clearStatus();
      }
    });

    field.addEventListener("blur", () => {
      if (field.value.trim().length > 0) {
        setFieldError(field, validateField(field));
      }
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearStatus();

    let firstInvalid = null;
    for (const field of fields) {
      const error = validateField(field);
      setFieldError(field, error);
      if (error && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = copy.sending;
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
        for (const field of fields) setFieldError(field, "");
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
