import { formatRange, loadGameCatalog } from './game-data.js';

try {
  const games = await loadGameCatalog();
  for (const game of games) {
    const card = document.getElementById('catalog-' + game.id);
    for (const facts of card?.querySelectorAll('[data-game-facts]') ?? []) {
      const labels = [
        formatRange(game.playersMin, game.playersMax) + ' гравців',
        formatRange(game.minutesMin, game.minutesMax) + ' хв',
        'Вік ' + game.ageMin + '+',
      ];
      for (const [index, item] of [...facts.children].entries()) {
        item.textContent = labels[index];
      }
    }
  }
} catch {
  // The catalogue keeps its complete, static card data if the network request fails.
}
