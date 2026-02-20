import { Game } from './Game.js';

window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    
    const startScreen = document.getElementById('start-screen');
    const startButton = document.getElementById('start-button');
    const hud = document.getElementById('hud');
    const gameOverScreen = document.getElementById('game-over');
    const restartButton = document.getElementById('restart-button');
    
    const scoreValue = document.getElementById('score-value');
    const coinValue = document.getElementById('coin-value');
    const finalScore = document.getElementById('final-score');
    const finalCoins = document.getElementById('final-coins');

    startButton.addEventListener('click', () => {
        startScreen.classList.add('hidden');
        hud.classList.remove('hidden');
        game.start();
    });

    restartButton.addEventListener('click', () => {
        gameOverScreen.classList.add('hidden');
        hud.classList.remove('hidden');
        game.restart();
    });

    // Game state change listeners
    game.onGameOver = (stats) => {
        hud.classList.add('hidden');
        gameOverScreen.classList.remove('hidden');
        finalScore.textContent = Math.floor(stats.score);
        finalCoins.textContent = stats.coins;
    };

    game.onScoreUpdate = (score) => {
        scoreValue.textContent = Math.floor(score).toString().padStart(5, '0');
    };

    game.onCoinUpdate = (coins) => {
        coinValue.textContent = coins;
    };
});
