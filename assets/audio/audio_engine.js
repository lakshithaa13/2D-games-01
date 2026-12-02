/**
 * Procedural Web Audio Synthesizer for "Obelisk: Sands of Time"
 * Generates atmospheric foley & musical chimes with zero external file failures.
 */
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.masterGain = null;
    }

    init() {
        if (this.ctx) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;
        this.masterGain.connect(this.ctx.destination);
    }

    unlock() {
        this.init();
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.03);
        }
        return this.muted;
    }

    playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.18, volume = 0.35, attack = 0.01 }) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx || !this.masterGain) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    playJump() {
        this.playTone({ freq: 240, endFreq: 490, type: "triangle", duration: 0.14, volume: 0.26 });
    }

    playLand() {
        this.playTone({ freq: 130, endFreq: 55, type: "sine", duration: 0.1, volume: 0.22 });
    }

    playShard() {
        this.playTone({ freq: 587.33, endFreq: 880, type: "sine", duration: 0.24, volume: 0.3 });
        setTimeout(() => this.playTone({ freq: 1174.66, endFreq: 1318.5, type: "triangle", duration: 0.26, volume: 0.2 }), 65);
    }

    playSwitch() {
        this.playTone({ freq: 190, endFreq: 120, type: "sawtooth", duration: 0.14, volume: 0.14 });
        this.playTone({ freq: 440, endFreq: 554.37, type: "sine", duration: 0.22, volume: 0.22 });
    }

    playChronosPulse() {
        this.playTone({ freq: 329.63, endFreq: 659.25, type: "sine", duration: 0.45, volume: 0.28, attack: 0.03 });
        this.playTone({ freq: 493.88, endFreq: 246.94, type: "triangle", duration: 0.5, volume: 0.2, attack: 0.04 });
    }

    playObeliskAwaken() {
        const notes = [392.0, 493.88, 587.33, 783.99];
        notes.forEach((n, idx) => {
            setTimeout(() => {
                this.playTone({ freq: n, endFreq: n * 1.01, type: "sine", duration: 0.55, volume: 0.24, attack: 0.02 });
            }, idx * 85);
        });
    }

    playObeliskUnveil() {
        this.playTone({ freq: 146.83, endFreq: 220.0, type: "triangle", duration: 0.42, volume: 0.22, attack: 0.03 });
        setTimeout(() => this.playTone({ freq: 440.0, endFreq: 523.25, type: "sine", duration: 0.35, volume: 0.16, attack: 0.02 }), 90);
    }

    playGearFreeze() {
        this.playTone({ freq: 523.25, endFreq: 783.99, type: "sine", duration: 0.22, volume: 0.24, attack: 0.01 });
        setTimeout(() => this.playTone({ freq: 1046.5, endFreq: 987.77, type: "triangle", duration: 0.28, volume: 0.15, attack: 0.02 }), 55);
    }

    playVictoryFanfare() {
        const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
        notes.forEach((n, idx) => {
            setTimeout(() => {
                this.playTone({ freq: n, endFreq: n * 1.015, type: idx === 4 ? "triangle" : "sine", duration: 0.48, volume: 0.22, attack: 0.02 });
            }, idx * 80);
        });
    }

    playGrandVictory() {
        const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
        notes.forEach((n, idx) => {
            setTimeout(() => {
                this.playTone({ freq: n, endFreq: n * 1.01, type: idx >= 4 ? "triangle" : "sine", duration: 0.65, volume: 0.22, attack: 0.02 });
            }, idx * 95);
        });
        setTimeout(() => {
            this.playTone({ freq: 293.66, endFreq: 293.66, type: "sine", duration: 0.85, volume: 0.16, attack: 0.04 });
            this.playTone({ freq: 587.33, endFreq: 587.33, type: "triangle", duration: 0.85, volume: 0.14, attack: 0.04 });
        }, 420);
    }

    playCheckpoint() {
        this.playTone({ freq: 523.25, endFreq: 523.25, type: "sine", duration: 0.24, volume: 0.22, attack: 0.01 });
        setTimeout(() => this.playTone({ freq: 783.99, endFreq: 1046.5, type: "triangle", duration: 0.3, volume: 0.18, attack: 0.01 }), 60);
    }

    playChronosEnd() {
        this.playTone({ freq: 440.0, endFreq: 220.0, type: "sine", duration: 0.28, volume: 0.16, attack: 0.02 });
    }

    playMenuClick() {
        this.playTone({ freq: 660, endFreq: 880, type: "triangle", duration: 0.08, volume: 0.16, attack: 0.005 });
    }

    playHazard() {
        this.playTone({ freq: 180, endFreq: 65, type: "sawtooth", duration: 0.28, volume: 0.25 });
    }

    playEnemyAlert() {
        this.playTone({ freq: 620, endFreq: 930, type: "sawtooth", duration: 0.11, volume: 0.16, attack: 0.01 });
        setTimeout(() => this.playTone({ freq: 880, endFreq: 740, type: "triangle", duration: 0.12, volume: 0.14 }), 70);
    }

    playWindGust(intensity = 0.7) {
        if (this.muted) return;
        this.unlock();
        if (!this.ctx || !this.masterGain) return;

        const dur = 0.55;
        const sampleCount = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        const now = this.ctx.currentTime;
        filter.frequency.setValueAtTime(260, now);
        filter.frequency.exponentialRampToValueAtTime(520 + intensity * 380, now + dur * 0.45);
        filter.frequency.exponentialRampToValueAtTime(220, now + dur);
        filter.Q.value = 1.6;

        const gain = this.ctx.createGain();
        const peak = Math.min(0.18, 0.05 + intensity * 0.12);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + dur * 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
        src.stop(now + dur + 0.02);
    }
}

window.AudioEngine = AudioEngine;
