const bookingForm = document.querySelector('#booking-form');
const bookingDate = bookingForm.elements.date;
const bookingTime = bookingForm.elements.time;
const bookingDuration = bookingForm.elements.duration;
const bookingButton = bookingForm.querySelector('[type="submit"]');
const bookingStatus = document.querySelector('#booking-result');
const timeHint = document.querySelector('#booking-time-hint');

const kyivClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Kyiv',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const closingTime = 22 * 60;
const slotInterval = 30;

function kyivNow() {
  const parts = Object.fromEntries(kyivClock.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute)
  };
}

function formatTime(minutes) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

function updateBookingTimes() {
  const now = kyivNow();
  const date = bookingDate.value;
  const previousTime = bookingTime.value;
  const slots = [];
  let hint = 'Оберіть дату й тривалість, щоб побачити доступний час.';
  let dateError = '';
  bookingDate.min = now.date;

  if (date && date >= now.date) {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (weekday === 1) {
      dateError = 'У понеділок клуб зачинено. Оберіть іншу дату.';
      hint = dateError;
    } else if (bookingDuration.value) {
      const openingTime = (weekday === 0 || weekday === 6 ? 11 : 14) * 60;
      const afterNow = (Math.floor(now.minutes / slotInterval) + 1) * slotInterval;
      const firstSlot = date === now.date ? Math.max(openingTime, afterNow) : openingTime;
      const duration = Number(bookingDuration.selectedOptions[0].dataset.minutes);
      const lastSlot = closingTime - duration;
      for (let time = firstSlot; time <= lastSlot; time += slotInterval) {
        slots.push(formatTime(time));
      }
      if (slots.length) {
        hint = `Доступний початок ${slots[0]}–${slots.at(-1)} за Києвом.`;
      } else {
        dateError = 'Для цієї тривалості вже немає часу. Оберіть іншу дату або тривалість.';
        hint = dateError;
      }
    }
  }

  bookingDate.setCustomValidity(dateError);
  if (timeHint.textContent !== hint) timeHint.textContent = hint;
  const placeholder = slots.length ? 'Оберіть час' : 'Немає доступних варіантів';
  bookingTime.replaceChildren(new Option(placeholder, ''), ...slots.map(time => new Option(time, time)));
  bookingTime.disabled = slots.length === 0;
  if (slots.includes(previousTime)) bookingTime.value = previousTime;
}

updateBookingTimes();
bookingButton.disabled = false;

bookingDate.addEventListener('focus', () => { bookingDate.min = kyivNow().date; });
bookingDate.addEventListener('input', updateBookingTimes);
bookingDuration.addEventListener('change', updateBookingTimes);

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (bookingButton.disabled) return;

  updateBookingTimes();
  const phone = bookingForm.elements.phone;
  phone.setCustomValidity('');
  const digits = phone.value.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    phone.setCustomValidity('Введіть номер телефону з 9–15 цифр.');
  }
  if (!bookingForm.reportValidity() || !bookingTime.value) return;

  bookingButton.disabled = true;
  bookingStatus.textContent = 'Надсилаємо заявку…';
  try {
    await window.sendGeekerForm(bookingForm, 'Geeker — заявка на бронювання');
    bookingForm.reset();
    updateBookingTimes();
    bookingStatus.textContent = 'Заявку надіслано. Бронювання потребує підтвердження Geeker.';
  } catch (error) {
    bookingStatus.textContent = error.message;
  } finally {
    bookingButton.disabled = false;
  }
});

bookingForm.elements.phone.addEventListener('input', (event) => {
  event.currentTarget.setCustomValidity('');
});
