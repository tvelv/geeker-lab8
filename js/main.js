/* Small progressive enhancement; layout and navigation work without JS. */
document.querySelectorAll("[data-card-interaction]").forEach((card) => {
  const toggle = card.querySelector(".card-toggle");
  const content = document.getElementById(toggle.getAttribute("aria-controls"));
  const front = card.querySelector(".flip-card__front");
  const label = toggle.querySelector(".card-toggle__label");
  const isGame = card.dataset.cardInteraction === "flip";
  const title = card.querySelector("h3").textContent;
  let pinned = false;
  let hovering = false;
  let suppressed = false;

  const render = () => {
    const expanded = pinned || (hovering && !suppressed);
    card.classList.toggle("is-expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    label.textContent = expanded ? (isGame ? "До обкладинки" : "Згорнути опис") : (isGame ? "Про гру" : "Детальніше про формат");
    toggle.setAttribute("aria-label", label.textContent + " · " + title);
    content.inert = !expanded;
    content.setAttribute("aria-hidden", String(!expanded));
    if (front) {
      front.inert = expanded;
      front.setAttribute("aria-hidden", String(expanded));
    }
  };

  card.classList.add("is-interactive");
  toggle.hidden = false;
  render();
  card.addEventListener("pointerenter", (event) => {
    // Use the actual pointer event: desktop WebViews can report hover:none.
    if (event.pointerType !== "mouse") return;
    hovering = true;
    suppressed = false;
    render();
  });
  card.addEventListener("pointerleave", () => {
    if (content.contains(document.activeElement)) pinned = true;
    hovering = false;
    suppressed = false;
    render();
  });
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    pinned = !expanded;
    suppressed = expanded;
    render();
  });
  card.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (content.contains(document.activeElement)) toggle.focus();
    pinned = false;
    suppressed = true;
    render();
  });
});
const filters = document.querySelector("#catalog-filter");
if (filters) {
  const cards = [...document.querySelectorAll("[data-category]")];
  const update = () => {
    const query = filters.elements.q.value.trim().toLocaleLowerCase("uk");
    const category = filters.elements.category.value;
    let count = 0;
    cards.forEach((card) => {
      const visible =
        (!query ||
          (card.textContent + " " + card.dataset.title)
            .toLocaleLowerCase("uk")
            .includes(query)) &&
        (!category || card.dataset.category === category);
      card.hidden = !visible;
      if (visible) count++;
    });
    document.querySelector("#result-count").textContent =
      `Знайдено ігор: ${count}`;
    document.querySelector("#catalog-empty").hidden = count !== 0;
  };
  filters.addEventListener("input", update);
  filters.addEventListener("reset", () => requestAnimationFrame(update));
  filters.addEventListener("submit", (event) => event.preventDefault());
}
const menu = document.querySelector(".lab7-menu");
if (menu) {
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    menu.open = false;
  }));
  menu.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
}

const videoDialog = document.querySelector("#game-video");
if (videoDialog && typeof videoDialog.showModal === "function" && location.protocol !== "file:") {
  const title = videoDialog.querySelector("h2");
  const player = videoDialog.querySelector(".game-video-dialog__player");
  const external = videoDialog.querySelector(".game-video-dialog__external");
  let trigger;

  document.querySelectorAll("[data-game-video]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      title.textContent = "Відео · " + link.dataset.videoTitle;
      external.href = link.href;

      const frame = document.createElement("iframe");
      frame.title = "Відео про гру " + link.dataset.videoTitle;
      frame.src = "https://www.youtube-nocookie.com/embed/" + link.dataset.gameVideo + "?rel=0";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allow = "encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      player.replaceChildren(frame);
      videoDialog.showModal();
    });
  });
  videoDialog.addEventListener("close", () => {
    player.replaceChildren();
    trigger?.focus();
  });
}

document.querySelectorAll('#booking-form input[name="phone"], #feedback-form input[name="phone"]').forEach((phone) => {
  const dialCode = '380';
  const prefix = '+' + dialCode;
  const compact = (value) => value.replace(/\D/g, '');
  const fullPhone = /^\+380[0-9]{9}$/;
  phone.inputMode = 'tel';
  phone.placeholder = '+380 (50) 123-45-67';
  phone.pattern = String.raw`\+380 \([0-9]{2}\) [0-9]{3}-[0-9]{2}-[0-9]{2}`;
  phone.title = 'Наприклад, +380 (50) 123-45-67';

  function applyMask() {
    const raw = phone.value;
    const digits = compact(raw);
    const explicitCountry = raw.trimStart().startsWith('+');
    if (explicitCountry && !digits.startsWith(dialCode)) {
      if (phone.value !== '+' + digits) phone.value = '+' + digits;
      return;
    }
    const prefixLength = digits.startsWith(dialCode) ? 3 : Number(digits.startsWith('0'));
    const local = digits.slice(prefixLength);
    if (local.length > 9) return;
    let formatted = digits ? prefix : '';
    if (local) formatted += ' (' + local.slice(0, 2);
    if (local.length > 2) formatted += ') ' + local.slice(2, 5);
    if (local.length > 5) formatted += '-' + local.slice(5, 7);
    if (local.length > 7) formatted += '-' + local.slice(7);
    if (raw === formatted) return;

    const caret = phone.selectionStart ?? raw.length;
    phone.value = formatted;
    if (document.activeElement !== phone) return;
    if (caret === raw.length) {
      phone.setSelectionRange(formatted.length, formatted.length);
      return;
    }
    const localBeforeCaret = Math.max(0, compact(raw.slice(0, caret)).length - prefixLength);
    let position = prefix.length;
    for (let remaining = localBeforeCaret; remaining > 0 && position < formatted.length;) {
      if (/[0-9]/.test(formatted[position])) remaining--;
      position++;
    }
    phone.setSelectionRange(position, position);
  }

  phone.addEventListener('beforeinput', (event) => {
    const backward = event.inputType === 'deleteContentBackward';
    if (!backward && event.inputType !== 'deleteContentForward') return;
    const caret = phone.selectionStart;
    const value = phone.value;
    if (!value.startsWith(prefix) || caret === null || caret !== phone.selectionEnd) return;
    if (value === prefix && backward && caret === prefix.length) {
      event.preventDefault();
      phone.value = '';
    } else {
      const step = backward ? -1 : 1;
      let index = backward ? caret - 1 : caret;
      if (index < prefix.length) {
        event.preventDefault();
        return;
      }
      if (!value[index] || /[0-9]/.test(value[index])) return;
      while (index >= prefix.length && value[index] && /[^0-9]/.test(value[index])) index += step;
      if (index < prefix.length || !value[index]) return;
      event.preventDefault();
      phone.setRangeText('', index, index + 1, 'end');
    }
    phone.dispatchEvent(new Event('input', { bubbles: true }));
  });

  phone.addEventListener('input', applyMask);
  phone.addEventListener('change', applyMask);
  phone.form.addEventListener('formdata', ({ formData }) => {
    const value = '+' + compact(formData.get('phone') || '');
    if (fullPhone.test(value)) formData.set('phone', value);
  });
  applyMask();
});
