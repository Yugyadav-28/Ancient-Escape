import * as THREE from 'three';
import { Player } from './Player.js';
import { World } from './World.js';
import { Input } from './Input.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xaaddee); // Bright sky blue
        this.scene.fog = new THREE.Fog(0xaaddee, 20, 100);

        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
        this.camera.position.set(0, 6, 12);
        this.camera.lookAt(0, 2, -5);

        this.setupLights();

        this.input = new Input();
        this.world = new World(this.scene);
        this.player = new Player(this.scene, this.input);

        this.score = 0;
        this.coins = 0;
        this.isRunning = false;
        this.lastTime = 0;

        this.onGameOver = null;
        this.onScoreUpdate = null;
        this.onCoinUpdate = null;

        window.addEventListener('resize', () => this.onResize());
        this.animate(0);
    }

    setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const sunLight = new THREE.DirectionalLight(0xf0c040, 1.2);
        sunLight.position.set(10, 20, 10);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.left = -50;
        sunLight.shadow.camera.right = 50;
        sunLight.shadow.camera.top = 50;
        sunLight.shadow.camera.bottom = -50;
        this.scene.add(sunLight);
    }

    start() {
        this.isRunning = true;
        this.score = 0;
        this.coins = 0;
        this.player.reset();
        this.world.reset();
    }

    restart() {
        this.start();
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    gameOver() {
        this.isRunning = false;
        if (this.onGameOver) {
            this.onGameOver({ score: this.score, coins: this.coins });
        }
    }

    animate(time) {
        requestAnimationFrame((t) => this.animate(t));

        const deltaTime = (time - this.lastTime) / 1000;
        this.lastTime = time;

        if (this.isRunning) {
            this.score += deltaTime * 10;
            if (this.onScoreUpdate) this.onScoreUpdate(this.score);

            this.player.update(deltaTime);
            this.world.update(deltaTime, this.player.speed);

            // Camera follow (relaxed)
            this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.player.mesh.position.x * 0.5, 0.05);

            // Collision detection
            if (this.world.checkCollisions(this.player)) {
                this.gameOver();
            }

            // Coin collection
            const collectedCoins = this.world.checkCoinCollection(this.player);
            if (collectedCoins > 0) {
                this.coins += collectedCoins;
                if (this.onCoinUpdate) this.onCoinUpdate(this.coins);
            }
        }

        this.renderer.render(this.scene, this.camera);
    }
}
