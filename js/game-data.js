export const genres = Object.freeze({
  strategy: 'Стратегія',
  party: 'Для компанії',
  cooperative: 'Кооперація',
});

let catalogRequest;

export function loadGameCatalog() {
  catalogRequest ??= fetch(new URL('../assets/data/data.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Не вдалося завантажити каталог.');
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data.games) || !data.games.length) throw new Error('Каталог ігор порожній.');
      return data.games;
    })
    .catch(error => {
      catalogRequest = undefined;
      throw error;
    });
  return catalogRequest;
}

export function formatRange(min, max) {
  return min === max ? String(min) : min + '–' + max;
}

export function recommendGames(games, { players, age, minutes, genre }) {
  return games.filter(game =>
    players >= game.playersMin && players <= game.playersMax &&
    age >= game.ageMin && minutes >= game.minutesMax &&
    (genre === '' || game.genre === genre)
  ).sort((a, b) =>
    a.minutesMax - b.minutesMax || a.title.localeCompare(b.title, 'uk')
  );
}
