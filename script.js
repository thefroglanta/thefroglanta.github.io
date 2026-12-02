const bookingForm = document.querySelector(".booking-card");
const bookingNote = document.querySelector("[data-booking-note]");
const heroSlides = [...document.querySelectorAll(".hero-slide")];
const heroDots = [...document.querySelectorAll(".hero-dots span")];
const foodGallery = document.querySelector(".food-gallery");
const foodSlides = foodGallery ? [...foodGallery.querySelectorAll("figure")] : [];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const cleanInput = (value, maxLength) =>
  String(value || "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .trim()
    .slice(0, maxLength);

if (heroSlides.length > 1 && !prefersReducedMotion) {
  let activeHeroSlide = 0;

  window.setInterval(() => {
    heroSlides[activeHeroSlide].classList.remove("active");
    heroDots[activeHeroSlide]?.classList.remove("active");

    activeHeroSlide = (activeHeroSlide + 1) % heroSlides.length;

    heroSlides[activeHeroSlide].classList.add("active");
    heroDots[activeHeroSlide]?.classList.add("active");
  }, 4800);
}

if (foodGallery && foodSlides.length > 1 && !prefersReducedMotion) {
  let activeFoodSlide = 0;
  let foodGalleryPaused = false;

  const pauseFoodGallery = () => {
    foodGalleryPaused = true;
  };

  const resumeFoodGallery = () => {
    foodGalleryPaused = false;
  };

  foodGallery.addEventListener("mouseenter", pauseFoodGallery);
  foodGallery.addEventListener("mouseleave", resumeFoodGallery);
  foodGallery.addEventListener("touchstart", pauseFoodGallery, { passive: true });
  foodGallery.addEventListener("touchend", resumeFoodGallery);

  window.setInterval(() => {
    if (foodGalleryPaused) return;

    activeFoodSlide = (activeFoodSlide + 1) % foodSlides.length;
    foodGallery.scrollTo({
      left: foodSlides[activeFoodSlide].offsetLeft - foodSlides[0].offsetLeft,
      behavior: "smooth",
    });
  }, 3200);
}

if (bookingForm && bookingNote) {
  const submitButton = bookingForm.querySelector('button[type="submit"]');
  const timeInput = bookingForm.elements.namedItem("time");
  const timeError = document.querySelector("#booking-time-error");
  const panel = bookingForm.querySelector("#time-panel");
  const toggle = bookingForm.querySelector(".time-toggle");
  const [hours, minutes] = panel.querySelectorAll("select");
  for (let hour = 17; hour <= 21; hour++) hours.add(new Option(String(hour), String(hour)));
  const refreshMinutes = () => {
    minutes.replaceChildren();
    const last = hours.value === "21" ? 30 : 59;
    for (let minute = 0; minute <= last; minute++) {
      const value = String(minute).padStart(2, "0");
      minutes.add(new Option(value, value));
    }
    minutes.selectedIndex = -1;
  };
  const showPanel = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      const [hour, minute] = timeInput.value.split(":");
      hours.value = /^(17|18|19|20|21)$/.test(hour) ? hour : "17";
      refreshMinutes();
      minutes.value = minute || "";
      hours.focus();
    }
  };
  toggle.addEventListener("click", () => showPanel(panel.hidden));
  hours.addEventListener("change", refreshMinutes);
  const commitMinute = () => {
    if (!minutes.value) return;
    timeInput.value = hours.value + ":" + minutes.value;
    validateTime();
    showPanel(false);
    timeInput.focus();
  };
  minutes.addEventListener("click", commitMinute);
  minutes.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commitMinute();
    }
  });
  const field = timeInput.closest(".time-field");
  field.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) { showPanel(false); toggle.focus(); }
  });
  document.addEventListener("pointerdown", event => {
    if (!panel.hidden && !field.contains(event.target)) showPanel(false);
  });
  field.addEventListener("focusout", event => {
    if (!field.contains(event.relatedTarget)) showPanel(false);
  });
  const validateTime = () => {
    timeInput.value = timeInput.value.replace(".", ":");
    timeInput.setCustomValidity("");
    const valid = /^(?:(?:17|18|19|20):[0-5][0-9]|21:(?:[0-2][0-9]|30))$/.test(timeInput.value);
    const message = valid ? "" : "Please enter a booking time between 17:00 and 21:30.";
    timeInput.setCustomValidity(message);
    timeInput.setAttribute("aria-invalid", String(!valid));
    timeError.textContent = message;
  };
  timeInput.addEventListener("input", validateTime);
  timeInput.addEventListener("change", validateTime);
  timeInput.addEventListener("invalid", validateTime);
  const emailInput = bookingForm.elements.namedItem("email");
  const emailError = document.querySelector("#booking-email-error");
  const validateEmail = () => {
    emailInput.setCustomValidity("");
    const value = emailInput.value.trim();
    const message = !value
      ? "Please enter your email address."
      : emailInput.validity.typeMismatch || !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(value)
        ? "Please enter a valid email address, for example name@example.com."
        : "";
    emailInput.setCustomValidity(message);
    emailInput.setAttribute("aria-invalid", String(Boolean(message)));
    emailError.textContent = message;
    return !message;
  };
  emailInput.addEventListener("input", validateEmail);
  emailInput.addEventListener("blur", () => {
    emailInput.value = emailInput.value.trim();
    validateEmail();
  });
  emailInput.addEventListener("invalid", validateEmail);
  let startedAt = Date.now();
  let sending = false;
  const warnIncomplete = () => {
    bookingNote.classList.add("is-error");
    bookingNote.textContent = "Please complete all required fields with valid details.";
  };
  bookingForm.addEventListener("invalid", warnIncomplete, true);
  bookingForm.addEventListener("input", () => {
    if (bookingNote.classList.contains("is-error")) {
      bookingNote.classList.remove("is-error");
      bookingNote.textContent = "";
    }
  });
  let nextSubmissionAt = 0;

  bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    if (Date.now() < nextSubmissionAt) {
      bookingNote.textContent = "Please wait a minute before sending another request.";
      return;
    }

    validateEmail();
    if (!bookingForm.reportValidity()) {
      bookingNote.textContent = "Please check your email and complete all required fields.";
      return;
    }

    const endpoint = bookingForm.dataset.bookingEndpoint;
    const rawFormData = new FormData(bookingForm);
    if (String(rawFormData.get("website") || "").trim()) {
      bookingNote.textContent = "Unable to send. Please call 084 443 2138 for assistance.";
      return;
    }
    if (Date.now() - startedAt < 3000) {
      bookingNote.textContent = "Please review your details and try again in a few seconds.";
      return;
    }
    const guests = Number(rawFormData.get("guests"));
    const time = String(rawFormData.get("time") || "");
    if (!/^(?:(?:17|18|19|20):[0-5][0-9]|21:(?:[0-2][0-9]|30))$/.test(time)) {
      bookingNote.textContent = "Please select a booking time between 17:00 and 21:30.";
      return;
    }

    if (!Number.isInteger(guests) || guests < 1 || guests > 10) {
      bookingNote.textContent = "Please enter a guest number from 1 to 10.";
      return;
    }

    const formData = new FormData();
    formData.set("name", cleanInput(rawFormData.get("name"), 80));
    const email = String(rawFormData.get("email") || "").trim();
    const phone = cleanInput(rawFormData.get("phone"), 32);
    formData.set("email", email);
    formData.set("phone", phone);
    // Keep contact populated for the existing Apps Script deployment.
    formData.set("contact", phone ? `${email} | ${phone}` : email);
    formData.set("date", cleanInput(rawFormData.get("date"), 10));
    formData.set("time", time);
    formData.set("guests", String(guests));
    formData.set("message", cleanInput(rawFormData.get("message"), 500));
    if (["name", "email", "date", "message"].some((key) => !formData.get(key))) {
      warnIncomplete();
      return;
    }
    formData.set("website", "");
    formData.set("startedAt", String(startedAt));

    if (!endpoint) {
      bookingNote.textContent = "Booking notifications are not connected yet. Please call 084 443 2138.";
      return;
    }

    bookingNote.textContent = "Sending your booking request...";
    bookingNote.classList.remove("is-error");
    sending = true;
    submitButton.disabled = true;
    bookingForm.setAttribute("aria-busy", "true");

    try {
      await fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        // Apps Script parses URL-encoded fields consistently; multipart is rejected.
        body: new URLSearchParams(formData),
      });

      // An opaque response does not confirm acceptance by Apps Script.
      nextSubmissionAt = Date.now() + 60000;
      startedAt = Date.now();
      const replyNotice = "We’ll reply to the email address you provided.";
      bookingNote.textContent = "Request sent for processing; delivery is not yet confirmed. " + replyNotice + " For assistance, call 084 443 2138.";
      window.alert(replyNotice);
    } catch (error) {
      bookingNote.textContent = "Sorry, the message could not be sent. Please call 084 443 2138.";
    } finally {
      sending = false;
      submitButton.disabled = false;
      bookingForm.removeAttribute("aria-busy");
    }
  });
}
