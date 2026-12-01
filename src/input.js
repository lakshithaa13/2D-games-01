/**
 * Keyboard Input Manager
 * Tracks held keys and single-frame edge triggers (justPressed / justReleased).
 */
class InputManager {
    constructor() {
        this.held = new Set();
        this.pressedThisFrame = new Set();
        this.releasedThisFrame = new Set();

        this.preventDefaultCodes = new Set([
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "Space"
        ]);

        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);
        this._onBlur = this._onBlur.bind(this);
    }

    attach() {
        window.addEventListener("keydown", this._onKeyDown);
        window.addEventListener("keyup", this._onKeyUp);
        window.addEventListener("blur", this._onBlur);
    }

    detach() {
        window.removeEventListener("keydown", this._onKeyDown);
        window.removeEventListener("keyup", this._onKeyUp);
        window.removeEventListener("blur", this._onBlur);
    }

    _onKeyDown(event) {
        if (this.preventDefaultCodes.has(event.code)) {
            event.preventDefault();
        }
        if (!this.held.has(event.code)) {
            this.pressedThisFrame.add(event.code);
        }
        this.held.add(event.code);
    }

    _onKeyUp(event) {
        if (this.held.has(event.code)) {
            this.releasedThisFrame.add(event.code);
        }
        this.held.delete(event.code);
    }

    _onBlur() {
        this.held.clear();
        this.pressedThisFrame.clear();
        this.releasedThisFrame.clear();
    }

    isDown(code) {
        return this.held.has(code);
    }

    isAnyDown(codes) {
        for (const code of codes) {
            if (this.held.has(code)) return true;
        }
        return false;
    }

    wasPressed(code) {
        return this.pressedThisFrame.has(code);
    }

    wasAnyPressed(codes) {
        for (const code of codes) {
            if (this.pressedThisFrame.has(code)) return true;
        }
        return false;
    }

    endFrame() {
        this.pressedThisFrame.clear();
        this.releasedThisFrame.clear();
    }
}

window.InputManager = InputManager;
