/* ============================================
   CONSTELLATION BACKGROUND - automatic random drift, full screen
   ============================================ */
const constellationSketch = (p) => {
    var constellation = [];
    var n;
    var d;
    var maxSpeed = 2.2;

    p.setup = function() {
        let canvas = p.createCanvas(p.windowWidth, p.windowHeight);
        canvas.parent('p5-canvas');
        p.pixelDensity(1);
        n = 200;

        for (var i = 0; i <= n; i++) {
            constellation.push(new star());
        }
        p.strokeWeight(0.75);
        p.stroke('#FFFFFF');
    };

    p.draw = function() {
        p.background('#000000');

        let centerX = p.width / 2;
        let centerY = p.height / 2;
        let textAreaRadius = p.min(p.width, p.height) * 0.35;
        let fadeRadius = textAreaRadius * 1.5;

        for (var i = 0; i < constellation.length; i++) {
            constellation[i].update();
            for (var j = 0; j < constellation.length; j++) {
                if (i > j) {
                    d = constellation[i].loc.dist(constellation[j].loc);
                    if (d <= p.width / 10) {
                        let midX = (constellation[i].loc.x + constellation[j].loc.x) / 2;
                        let midY = (constellation[i].loc.y + constellation[j].loc.y) / 2;
                        let distFromCenter = p.dist(midX, midY, centerX, centerY);

                        let opacity = 255;
                        if (distFromCenter < fadeRadius) {
                            if (distFromCenter < textAreaRadius) {
                                opacity = 0;
                            } else {
                                opacity = p.map(distFromCenter, textAreaRadius, fadeRadius, 0, 255);
                            }
                        }

                        if (opacity > 0) {
                            p.stroke(255, 255, 255, opacity);
                            p.line(constellation[i].loc.x, constellation[i].loc.y, constellation[j].loc.x, constellation[j].loc.y);
                        }
                    }
                }
            }
        }

        p.stroke('#FFFFFF');
    };

    p.windowResized = function() {
        p.resizeCanvas(p.windowWidth, p.windowHeight);
    };

    function star() {
        // Start scattered randomly across the whole screen
        this.loc = p.createVector(p.random(0, p.width), p.random(0, p.height));
        // Random initial direction and speed
        this.speed = p5.Vector.random2D();
        this.speed.mult(p.random(0.3, maxSpeed * 0.7));

        this.update = function() {
            // Random drift: add small random acceleration each frame (automatic, no mouse)
            var bump = p5.Vector.random2D();
            bump.mult(0.12);
            this.speed.add(bump);

            // Keep speed within bounds so motion stays smooth and doesn’t explode
            var mag = this.speed.mag();
            if (mag > maxSpeed) {
                this.speed.normalize().mult(maxSpeed);
            } else if (mag < 0.15) {
                this.speed.normalize().mult(0.15);
            }

            this.loc.add(this.speed);

            // Wrap at screen edges so it keeps moving across the whole area
            if (this.loc.x < 0) this.loc.x += p.width;
            if (this.loc.x > p.width) this.loc.x -= p.width;
            if (this.loc.y < 0) this.loc.y += p.height;
            if (this.loc.y > p.height) this.loc.y -= p.height;
        };
    }
};

let constellationInstance = new p5(constellationSketch);

/* ============================================
   NARRATION TEXT (ONLY THIS BLOCK ACTIVE)
   ============================================ */
const introText = "You are surrounded by a world you think you know. Yet what you perceive is not the world itself. What you experience as reality is constructed inside you, built by your brain, for your brain. Even the world around you.";

const textDisplay = document.getElementById('textDisplay');
/* Character delay chosen so typing finishes roughly when speech does (~0.8 rate) */
const charDelay = 95;
const fadeOutDelay = 1000;

function splitIntoLines(text) {
    const lines = [];
    let currentLine = '';

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        currentLine += char;

        if (char === '.' || char === '!' || char === '?' || char === '\n') {
            if (char === '\n' && currentLine.trim() === '') {
                if (lines.length > 0) {
                    lines.push('');
                }
                currentLine = '';
            } else {
                lines.push(currentLine.trim());
                currentLine = '';
            }
        }
    }

    if (currentLine.trim()) {
        lines.push(currentLine.trim());
    }

    return lines.filter(line => line.length > 0);
}

let isNarrationActive = false;
let currentNarrationTimeouts = [];

/* ============================================
   NARRATION SPEECH (TTS - old narrator voice, typing synced to speech)
   ============================================ */
var narrationSpeechRate = 0.8;
var narrationSpeechPitch = 0.92;
var narrationSpeechVolume = 1;
var narrationSoundEnabled = true;

function stopNarrationSpeech() {
    if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel();
    }
}

function getNarratorVoice() {
    var voices = window.speechSynthesis.getVoices();
    var en = voices.filter(function(v) { return v.lang.startsWith('en'); });
    var preferred = [
        'Microsoft David', 'Microsoft Zira', 'Microsoft Mark',
        'Microsoft', 'Daniel', 'Fred', 'Alex', 'Samantha', 'Karen'
    ];
    for (var i = 0; i < preferred.length; i++) {
        var found = en.filter(function(v) { return v.name.indexOf(preferred[i]) !== -1; });
        if (found.length) return found[0];
    }
    return en[0] || null;
}

function speakNarrationLine(text) {
    if (!text || typeof window.speechSynthesis === 'undefined') return;
    window.speechSynthesis.cancel();
    var t = (text || '').trim();
    if (!t) return;
    var u = new SpeechSynthesisUtterance(t);
    u.rate = narrationSpeechRate;
    u.pitch = narrationSpeechPitch;
    u.volume = narrationSpeechVolume;
    u.lang = 'en-US';
    var voice = getNarratorVoice();
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
}

if (typeof window.speechSynthesis !== 'undefined') {
    window.speechSynthesis.getVoices();
    window.addEventListener('voiceschanged', function() { window.speechSynthesis.getVoices(); });
}

function displayNarration(narrationText, onComplete, options) {
    options = options || {};
    var keepLastLine = options.keepLastLine === true;
    var smallText = options.smallText === true;

    if (isNarrationActive) return;

    isNarrationActive = true;
    currentNarrationTimeouts = [];
    stopNarrationSpeech();

    textDisplay.innerHTML = '';
    document.getElementById('startOverBtn').classList.add('show');
    var container = document.querySelector('.container');
    if (smallText) container.classList.add('small-text');
    else container.classList.remove('small-text');

    let localLineIndex = 0;
    let localCharIndex = 0;
    let localCurrentLineElement = null;
    let localCursor = null;

    container.style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';

    const lines = splitIntoLines(narrationText);

    document.getElementById('startOverBtn').onclick = resetToStart;

    function typeLine() {
        if (localLineIndex >= lines.length) {
            if (localCursor) localCursor.remove();
            document.getElementById('startOverBtn').onclick = resetToStart;
            isNarrationActive = false;
            if (onComplete) {
                var timeoutId = setTimeout(onComplete, 600);
                currentNarrationTimeouts.push(timeoutId);
            }
            return;
        }

        var line = lines[localLineIndex];
        localCharIndex = 0;

        localCurrentLineElement = document.createElement('div');
        localCurrentLineElement.className = 'line';
        textDisplay.appendChild(localCurrentLineElement);

        localCursor = document.createElement('span');
        localCursor.className = 'cursor';
        localCurrentLineElement.appendChild(localCursor);

        if (narrationSoundEnabled) speakNarrationLine(line);
        var startTyping = setTimeout(typeChar, narrationSoundEnabled ? 180 : 0);
        currentNarrationTimeouts.push(startTyping);
    }

    function typeChar() {
        if (localLineIndex >= lines.length) {
            if (localCursor) localCursor.remove();
            return;
        }

        var line = lines[localLineIndex];

        if (localCharIndex < line.length) {
            var ch = line[localCharIndex];
            var span = document.createElement('span');
            span.className = 'char';
            span.textContent = ch === ' ' ? '\u00A0' : ch;

            localCurrentLineElement.insertBefore(span, localCursor);
            localCharIndex++;

            var delay = charDelay;
            if (ch === ',' || ch === ';' || ch === ':') delay = charDelay * 2;
            else if (ch === '.' || ch === '!' || ch === '?') delay = charDelay * 1.5;

            var tid = setTimeout(typeChar, delay);
            currentNarrationTimeouts.push(tid);
        } else {
            if (localCursor) localCursor.remove();
            localCursor = null;

            if (keepLastLine && localLineIndex === lines.length - 1) {
                isNarrationActive = false;
                if (onComplete) {
                    var t = setTimeout(onComplete, 400);
                    currentNarrationTimeouts.push(t);
                }
                return;
            }

            var tid1 = setTimeout(function() {
                if (localCurrentLineElement) {
                    localCurrentLineElement.classList.add('fade-out');
                    var tid2 = setTimeout(function() {
                        if (localCurrentLineElement) localCurrentLineElement.remove();
                        localLineIndex++;
                        typeLine();
                    }, 800);
                    currentNarrationTimeouts.push(tid2);
                }
            }, fadeOutDelay);
            currentNarrationTimeouts.push(tid1);
        }
    }

    var initialTimeoutId = setTimeout(typeLine, 600);
    currentNarrationTimeouts.push(initialTimeoutId);
}

/* ============================================
   AUDIO
   ============================================ */
const backgroundMusic = document.getElementById('backgroundMusic');
const audioCap = document.getElementById('audioCap');
const ANXIETY_DURATION_MS = 30000;
const BACKGROUND_VOLUME_NORMAL = 0.5;
const BACKGROUND_VOLUME_LOWERED = 0.15;

function playBackgroundMusic() {
    if (!backgroundMusic) return;
    backgroundMusic.volume = BACKGROUND_VOLUME_NORMAL;
    backgroundMusic.play().catch(() => {});
}
window.addEventListener('load', playBackgroundMusic);
document.addEventListener('click', function() {
    if (backgroundMusic && backgroundMusic.paused) playBackgroundMusic();
}, { once: true });

/* ============================================
   POST-NARRATION PHASES: Zone Red → ANXIETY (30s + fade out) → Anger text → SOCIETY (30s + fade out)
   ============================================ */
const FADE_OUT_DURATION_MS = 2000;
const ANGER_HOLD_MS = 5000;
const DELAY_BEFORE_SOCIETY_MS = 2000;
const WALK_AROUND_SECTION_MS = 30000;

let phaseTimeouts = [];

function clearAllPhaseTimeouts() {
    phaseTimeouts.forEach(function(id) { clearTimeout(id); });
    phaseTimeouts = [];
}

function playAudioCap() {
    if (!audioCap) return;
    audioCap.volume = 0.7;
    audioCap.currentTime = 0;
    audioCap.play().catch(function () {
        var tryOnce = function () {
            document.removeEventListener('click', tryOnce);
            document.removeEventListener('touchend', tryOnce);
            audioCap.play().catch(function () {});
        };
        document.addEventListener('click', tryOnce, { once: true });
        document.addEventListener('touchend', tryOnce, { once: true });
    });
}

function fadeOutAudioCap(done) {
    if (!audioCap || audioCap.paused) {
        if (done) done();
        return;
    }
    var startVol = audioCap.volume;
    var startTime = performance.now();
    function step(now) {
        var elapsed = now - startTime;
        var t = Math.min(elapsed / FADE_OUT_DURATION_MS, 1);
        audioCap.volume = Math.max(0, startVol * (1 - t));
        if (t < 1) {
            requestAnimationFrame(step);
        } else {
            audioCap.pause();
            audioCap.currentTime = 0;
            if (done) done();
        }
    }
    requestAnimationFrame(step);
}

function showZoneRed() {
    var el = document.getElementById('zoneRed');
    if (el) el.classList.add('visible');
}

function startAnxietyPhase() {
    showZoneRed();
    phaseTimeouts.push(setTimeout(function() {
        var anxietyEl = document.getElementById('anxietyWord');
        if (anxietyEl) anxietyEl.classList.add('visible');
        if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_LOWERED;
        playAudioCap();
        phaseTimeouts.push(setTimeout(function() {
            var zoneRedEl = document.getElementById('zoneRed');
            var anxietyEl = document.getElementById('anxietyWord');
            if (zoneRedEl) zoneRedEl.classList.add('fade-out');
            if (anxietyEl) anxietyEl.classList.add('fade-out');
            fadeOutAudioCap(function() {
                phaseTimeouts.push(setTimeout(function() {
                    if (zoneRedEl) {
                        zoneRedEl.classList.remove('visible', 'fade-out');
                    }
                    if (anxietyEl) {
                        anxietyEl.classList.remove('visible', 'fade-out');
                    }
                    if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_NORMAL;
                    showAngerText();
                }, FADE_OUT_DURATION_MS + 200));
            });
        }, ANXIETY_DURATION_MS));
    }, 2000));
}

function showAngerText() {
    document.querySelector('.container').style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';
    displayNarration("The world is angry when you're angry.", function() {
        document.querySelector('.container').style.display = 'none';
        var zoneBlueEl = document.getElementById('zoneBlue');
        if (zoneBlueEl) zoneBlueEl.classList.add('visible');
        phaseTimeouts.push(setTimeout(startSocietyPhase, DELAY_BEFORE_SOCIETY_MS));
    });
}

function startSocietyPhase() {
    var societyEl = document.getElementById('societyWord');
    var zoneBlueEl = document.getElementById('zoneBlue');
    if (societyEl) societyEl.classList.add('visible');
    if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_LOWERED;
    playAudioCap();
    phaseTimeouts.push(setTimeout(function() {
        if (societyEl) societyEl.classList.add('fade-out');
        if (zoneBlueEl) zoneBlueEl.classList.add('fade-out');
        fadeOutAudioCap(function() {
            phaseTimeouts.push(setTimeout(function() {
                if (societyEl) {
                    societyEl.classList.remove('visible', 'fade-out');
                }
                if (zoneBlueEl) {
                    zoneBlueEl.classList.remove('visible', 'fade-out');
                }
                if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_NORMAL;
                showAnxiousSentence();
            }, FADE_OUT_DURATION_MS + 200));
        });
    }, ANXIETY_DURATION_MS));
}

function showAnxiousSentence() {
    document.querySelector('.container').style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';
    displayNarration("The world around you appears anxious when you construct it that way.", function() {
        document.querySelector('.container').style.display = 'none';
        var zoneGreenEl = document.getElementById('zoneGreen');
        if (zoneGreenEl) {
            zoneGreenEl.classList.remove('fade-out');
            requestAnimationFrame(function() {
                zoneGreenEl.classList.add('visible');
            });
        }
        phaseTimeouts.push(setTimeout(startExcitedPhase, DELAY_BEFORE_SOCIETY_MS));
    });
}

function startExcitedPhase() {
    var excitedEl = document.getElementById('excitedWord');
    var zoneGreenEl = document.getElementById('zoneGreen');
    if (excitedEl) excitedEl.classList.add('visible');
    if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_LOWERED;
    playAudioCap();
    phaseTimeouts.push(setTimeout(function() {
        if (excitedEl) excitedEl.classList.add('fade-out');
        if (zoneGreenEl) zoneGreenEl.classList.add('fade-out');
        fadeOutAudioCap(function() {
            phaseTimeouts.push(setTimeout(function() {
                if (excitedEl) {
                    excitedEl.classList.remove('visible', 'fade-out');
                }
                if (zoneGreenEl) {
                    zoneGreenEl.classList.remove('visible', 'fade-out');
                }
                if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_NORMAL;
                showHappySentence();
            }, FADE_OUT_DURATION_MS + 200));
        });
    }, ANXIETY_DURATION_MS));
}

function showHappySentence() {
    document.querySelector('.container').style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';
    displayNarration("The world appears happy and calm when you are!", function() {
        document.querySelector('.container').style.display = 'none';
        showWalkAroundSentence();
    });
}

function showWalkAroundSentence() {
    var container = document.querySelector('.container');
    var zoneRgbEl = document.getElementById('zoneRgb');
    container.style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';
    if (zoneRgbEl) zoneRgbEl.classList.add('visible');
    var sectionEndTimeout = setTimeout(function() {
        container.classList.add('fade-out');
        if (zoneRgbEl) zoneRgbEl.classList.add('fade-out');
        phaseTimeouts.push(setTimeout(function() {
            container.classList.remove('small-text', 'fade-out');
            container.style.display = 'none';
            container.style.opacity = '';
            if (zoneRgbEl) zoneRgbEl.classList.remove('visible', 'fade-out');
            textDisplay.innerHTML = '';
            var vrEl = document.getElementById('vrProceedText');
            if (vrEl) vrEl.classList.add('visible');
            phaseTimeouts.push(setTimeout(function() {
                if (vrEl) vrEl.classList.add('fade-out');
                phaseTimeouts.push(setTimeout(function() {
                    if (vrEl) vrEl.classList.remove('visible', 'fade-out');
                }, 1500));
            }, ANGER_HOLD_MS));
        }, 2100));
    }, WALK_AROUND_SECTION_MS);
    phaseTimeouts.push(sectionEndTimeout);
    displayNarration("Now walk around to see towards your ground how the mixed realities introduce something new.", function() {}, { keepLastLine: true, smallText: true });
}

function cancelAnxietyPhase() {
    stopNarrationSpeech();
    clearAllPhaseTimeouts();
    var zoneRedEl = document.getElementById('zoneRed');
    var zoneBlueEl = document.getElementById('zoneBlue');
    var zoneGreenEl = document.getElementById('zoneGreen');
    var zoneRgbEl = document.getElementById('zoneRgb');
    var anxietyEl = document.getElementById('anxietyWord');
    var angerEl = document.getElementById('angerText');
    var societyEl = document.getElementById('societyWord');
    var excitedEl = document.getElementById('excitedWord');
    var anxiousEl = document.getElementById('anxiousSentence');
    var happyEl = document.getElementById('happySentence');
    var vrEl = document.getElementById('vrProceedText');
    var container = document.querySelector('.container');
    if (zoneRedEl) zoneRedEl.classList.remove('visible', 'fade-out');
    if (zoneBlueEl) zoneBlueEl.classList.remove('visible', 'fade-out');
    if (zoneGreenEl) zoneGreenEl.classList.remove('visible', 'fade-out');
    if (zoneRgbEl) zoneRgbEl.classList.remove('visible', 'fade-out');
    if (container) {
        container.classList.remove('small-text', 'fade-out');
        container.style.opacity = '';
    }
    if (anxietyEl) anxietyEl.classList.remove('visible', 'fade-out');
    if (angerEl) angerEl.classList.remove('visible', 'fade-out');
    if (societyEl) societyEl.classList.remove('visible', 'fade-out');
    if (excitedEl) excitedEl.classList.remove('visible', 'fade-out');
    if (anxiousEl) anxiousEl.classList.remove('visible', 'fade-out');
    if (happyEl) happyEl.classList.remove('visible', 'fade-out');
    if (vrEl) vrEl.classList.remove('visible', 'fade-out');
    if (audioCap) {
        audioCap.pause();
        audioCap.currentTime = 0;
    }
    if (backgroundMusic) backgroundMusic.volume = BACKGROUND_VOLUME_NORMAL;
}

/* ============================================
   START BUTTON (CENTERED) → TYPING EXPERIENCE
   ============================================ */
document.getElementById('startButton').addEventListener('click', function() {
    this.classList.remove('show');
    this.classList.add('hidden');
    document.getElementById('startOverBtn').classList.add('show');

    document.querySelector('.container').style.display = 'flex';
    document.getElementById('p5-canvas').style.display = 'block';

    // Unlock AudioCap for later (browsers require a user gesture before playing)
    if (audioCap) {
        audioCap.load();
        audioCap.volume = 0.7;
        var p = audioCap.play();
        if (p && typeof p.then === 'function') {
            p.then(function() { audioCap.pause(); audioCap.currentTime = 0; }).catch(function() {});
        }
    }

    displayNarration(introText, () => {
        document.getElementById('startOverBtn').onclick = resetToStart;
        startAnxietyPhase();
    });
});

function resetToStart() {
    cancelAnxietyPhase();
    currentNarrationTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    currentNarrationTimeouts = [];
    textDisplay.innerHTML = '';
    isNarrationActive = false;
    document.querySelector('.container').style.display = 'none';
    document.getElementById('startButton').classList.remove('hidden');
    document.getElementById('startButton').classList.add('show');
    document.getElementById('startOverBtn').classList.remove('show');
    document.getElementById('startOverBtn').onclick = null;
}

// Initial state: only button visible (container hidden)
document.querySelector('.container').style.display = 'none';

// Show centered start button on load
setTimeout(function() {
    document.getElementById('startButton').classList.add('show');
}, 600);

/* Narration sound toggle (Speaker on / Text only) */
(function() {
    var btn = document.getElementById('narrationSoundBtn');
    var label = btn ? btn.querySelector('.narration-sound-label') : null;
    function updateUi() {
        if (!btn) return;
        if (narrationSoundEnabled) {
            btn.classList.remove('sound-off');
            if (label) label.textContent = 'Speaker on';
        } else {
            btn.classList.add('sound-off');
            if (label) label.textContent = 'Text only';
            stopNarrationSpeech();
        }
    }
    if (btn) {
        btn.addEventListener('click', function() {
            narrationSoundEnabled = !narrationSoundEnabled;
            updateUi();
        });
        updateUi();
    }
})();
