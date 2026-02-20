export class Input {
    constructor() {
        this.keys = {};

        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    isPressed(code) {
        return !!this.keys[code];
    }

    // High-level helpers
    get jump() { return this.isPressed('Space') || this.isPressed('KeyW') || this.isPressed('ArrowUp'); }
    get slide() { return this.isPressed('KeyS') || this.isPressed('ArrowDown'); }
    get left() { return this.isPressed('KeyA') || this.isPressed('ArrowLeft'); }
    get right() { return this.isPressed('KeyD') || this.isPressed('ArrowRight'); }
}
