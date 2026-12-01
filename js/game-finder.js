import { formatRange, genres, loadGameCatalog, recommendGames } from './game-data.js';

const form = document.getElementById('game-finder');
const fields = form.querySelector('fieldset');
const message = document.getElementById('finder-status');
const results = document.getElementById('finder-results');
const copy = document.getElementById('finder-copy');
const template = document.getElementById('finder-card');
const countFormat = new Intl.PluralRules('uk');
const nouns = { one: 'гра', few: 'гри', many: 'ігор', other: 'ігор' };
let revision = 0;
let selectedGames = [];

fields.disabled = false;

function clearResults() {
  revision += 1;
  selectedGames = [];
  message.textContent = '';
  results.replaceChildren();
  results.hidden = true;
  results.removeAttribute('aria-busy');
  copy.hidden = true;
}

function renderGames(games) {
  for (const game of games) {
    const card = template.content.cloneNode(true);
    const image = card.querySelector('img');
    image.src = game.cover;
    image.alt = 'Обкладинка гри «' + game.title + '»';
    card.querySelector('[data-game-title]').textContent = game.title;
    card.querySelector('[data-game-genre]').textContent = genres[game.genre];
    card.querySelector('[data-game-description]').textContent = game.description;
    card.querySelector('[data-game-players]').textContent = formatRange(game.playersMin, game.playersMax);
    card.querySelector('[data-game-age]').textContent = game.ageMin + '+';
    card.querySelector('[data-game-time]').textContent = formatRange(game.minutesMin, game.minutesMax) + ' хв';
    const link = card.querySelector('a');
    link.href = 'catalog.html#catalog-' + game.id;
    link.setAttribute('aria-label', 'У каталозі: ' + game.title);
    results.append(card);
  }
  results.hidden = false;
  copy.textContent = 'Скопіювати добірку';
  copy.hidden = false;
}

form.addEventListener('input', clearResults);
form.addEventListener('reset', clearResults);
form.addEventListener('submit', async event => {
  event.preventDefault();
  clearResults();
  const request = revision;
  const data = new FormData(form);
  const criteria = {
    players: Number(data.get('players')),
    age: Number(data.get('age')),
    minutes: Number(data.get('minutes')),
    genre: data.get('genre'),
  };
  message.textContent = 'Завантажуємо каталог…';
  results.setAttribute('aria-busy', 'true');

  try {
    const games = await loadGameCatalog();
    if (request !== revision) return;
    selectedGames = recommendGames(games, criteria);
    if (!selectedGames.length) {
      message.textContent = criteria.players > Math.max(...games.map(game => game.playersMax))
        ? 'У каталозі немає гри для такої великої компанії за одним столом. Можна розділитися на кілька груп і зробити підбір для кожної.'
        : 'Ігор за цими умовами немає. Спробуйте обрати будь-який жанр або збільшити час партії. Вкажіть фактичну кількість і вік гравців.';
      return;
    }
    const count = selectedGames.length;
    message.textContent = 'Підходить ' + count + ' ' + nouns[countFormat.select(count)] + '. Спочатку показано коротші партії.';
    renderGames(selectedGames);
  } catch {
    if (request === revision) message.textContent = 'Каталог не завантажився. Натисніть «Підібрати ігри» ще раз або відкрийте каталог напряму.';
  } finally {
    if (request === revision) results.removeAttribute('aria-busy');
  }
});

copy.addEventListener('click', async () => {
  const request = revision;
  const names = selectedGames.map(game => game.title + ' · ' + formatRange(game.minutesMin, game.minutesMax) + ' хв');
  try {
    await navigator.clipboard.writeText(names.join('\n'));
    if (request === revision) copy.textContent = 'Добірку скопійовано';
  } catch {
    if (request === revision) message.textContent = 'Копіювання недоступне. Назви можна виділити й скопіювати зі списку.';
  }
});
