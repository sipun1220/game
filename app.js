let gameseq = [];
let userseq = [];
let btns= ["yellow","red","green","purple"];
let level = 0;
let started = false;
let h2 = document.querySelector("h2");
let stageValue = document.querySelector("#stage-value");
let bestValue = document.querySelector("#best-value");
let statusText = document.querySelector("#status-text");
let bestScore = 0;
let audioContext = null;
let masterGain = null;
let backgroundMusicStarted = false;
let backgroundMusicTimer = null;
let musicStep = 0;
let isMuted = false;
let masterVolume = 0.42;
let muteToggle = document.querySelector("#mute-toggle");
let volumeSlider = document.querySelector("#volume-slider");

const colorFrequencies = {
   yellow: 523.25,
   red: 392,
   green: 659.25,
   purple: 311.13,
};

const ambientPattern = [
   261.63,
   329.63,
   392,
   523.25,
   392,
   329.63,
   293.66,
   246.94,
];

const ambientChords = [
   [261.63, 329.63, 392],
   [246.94, 311.13, 392],
   [220, 277.18, 349.23],
   [196, 246.94, 329.63],
];

const chiptuneLead = [
   523.25,
   659.25,
   783.99,
   659.25,
   587.33,
   523.25,
   440,
   392,
   440,
   523.25,
   587.33,
   659.25,
   587.33,
   523.25,
   493.88,
   440,
];

const chiptuneBass = [
   130.81,
   155.56,
   174.61,
   196,
];

function ensureAudio() {
   if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioContext.createGain();
      masterGain.connect(audioContext.destination);
      masterGain.gain.value = masterVolume;
   }

   if (audioContext.state === "suspended") {
      audioContext.resume();
   }

   return audioContext;
}

function playTone(frequency, duration, type = "sine", volume = 0.08) {
   const context = ensureAudio();
   const oscillator = context.createOscillator();
   const gainNode = context.createGain();

   oscillator.type = type;
   oscillator.frequency.value = frequency;
   gainNode.gain.value = volume;

   oscillator.connect(gainNode);
   gainNode.connect(masterGain);

   const now = context.currentTime;
   gainNode.gain.setValueAtTime(volume, now);
   gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

   oscillator.start(now);
   oscillator.stop(now + duration + 0.02);
}

function playAmbientNote(frequency, duration, volume) {
   const context = ensureAudio();
   const oscillator = context.createOscillator();
   const gainNode = context.createGain();
   const lowpass = context.createBiquadFilter();

   oscillator.type = "triangle";
   oscillator.frequency.value = frequency;
   lowpass.type = "lowpass";
   lowpass.frequency.value = 700;

   gainNode.gain.value = volume;

   oscillator.connect(lowpass);
   lowpass.connect(gainNode);
   gainNode.connect(masterGain);

   const now = context.currentTime;
   gainNode.gain.setValueAtTime(volume * 0.7, now);
   gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

   oscillator.start(now);
   oscillator.stop(now + duration + 0.05);
}

function playChipLead(frequency, duration, volume) {
   const context = ensureAudio();
   const oscillator = context.createOscillator();
   const gainNode = context.createGain();
   const filter = context.createBiquadFilter();

   oscillator.type = "square";
   oscillator.frequency.value = frequency;
   oscillator.detune.value = -7;

   filter.type = "lowpass";
   filter.frequency.value = 1800;

   gainNode.gain.value = volume;

   oscillator.connect(filter);
   filter.connect(gainNode);
   gainNode.connect(masterGain);

   const now = context.currentTime;
   gainNode.gain.setValueAtTime(volume, now);
   gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

   oscillator.start(now);
   oscillator.stop(now + duration + 0.03);
}

function playChipBass(frequency, duration, volume) {
   const context = ensureAudio();
   const oscillator = context.createOscillator();
   const gainNode = context.createGain();

   oscillator.type = "triangle";
   oscillator.frequency.value = frequency;

   gainNode.gain.value = volume;

   oscillator.connect(gainNode);
   gainNode.connect(masterGain);

   const now = context.currentTime;
   gainNode.gain.setValueAtTime(volume, now);
   gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

   oscillator.start(now);
   oscillator.stop(now + duration + 0.02);
}

function playAmbientChord(chord, duration, volume) {
   chord.forEach((frequency, index) => {
      setTimeout(function () {
         playAmbientNote(frequency, duration, volume / (index === 0 ? 1.2 : 1));
      }, index * 35);
   });
}

function playKick() {
   const context = ensureAudio();
   const oscillator = context.createOscillator();
   const gainNode = context.createGain();

   oscillator.type = "sine";
   oscillator.frequency.setValueAtTime(140, context.currentTime);
   oscillator.frequency.exponentialRampToValueAtTime(45, context.currentTime + 0.12);

   gainNode.gain.setValueAtTime(0.09, context.currentTime);
   gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18);

   oscillator.connect(gainNode);
   gainNode.connect(context.destination);
   oscillator.start();
   oscillator.stop(context.currentTime + 0.2);
}

function playSnare() {
   const context = ensureAudio();
   const bufferSize = context.sampleRate * 0.12;
   const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
   const data = buffer.getChannelData(0);

   for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
   }

   const noise = context.createBufferSource();
   noise.buffer = buffer;

   const bandPass = context.createBiquadFilter();
   bandPass.type = "bandpass";
   bandPass.frequency.value = 1800;

   const gainNode = context.createGain();
   gainNode.gain.setValueAtTime(0.08, context.currentTime);
   gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.14);

   noise.connect(bandPass);
   bandPass.connect(gainNode);
   gainNode.connect(masterGain);
   noise.start();
   noise.stop(context.currentTime + 0.14);
}

function playHat() {
   const context = ensureAudio();
   const bufferSize = context.sampleRate * 0.03;
   const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
   const data = buffer.getChannelData(0);

   for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
   }

   const noise = context.createBufferSource();
   noise.buffer = buffer;

   const highPass = context.createBiquadFilter();
   highPass.type = "highpass";
   highPass.frequency.value = 6500;

   const gainNode = context.createGain();
   gainNode.gain.setValueAtTime(0.03, context.currentTime);
   gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.05);

   noise.connect(highPass);
   highPass.connect(gainNode);
   gainNode.connect(masterGain);
   noise.start();
   noise.stop(context.currentTime + 0.05);
}

function startBackgroundMusic() {
   if (backgroundMusicStarted) {
      return;
   }

   backgroundMusicStarted = true;
   musicStep = 0;
   playAmbientChord(ambientChords[0], 0.75, 0.04);

   backgroundMusicTimer = setInterval(function () {
      const stepInBar = musicStep % 8;
      const chord = ambientChords[Math.floor(musicStep / 8) % ambientChords.length];
      const leadNote = chiptuneLead[musicStep % chiptuneLead.length];
      const bassNote = chiptuneBass[Math.floor(musicStep / 4) % chiptuneBass.length];

      if (stepInBar === 0) {
         playAmbientChord(chord, 0.55, 0.032);
         playKick();
         playChipBass(bassNote, 0.16, 0.05);
      }

      if (stepInBar === 2 || stepInBar === 6) {
         playChipBass(bassNote / 2, 0.12, 0.028);
      }

      if (stepInBar === 4) {
         playAmbientChord(chord, 0.45, 0.028);
         playSnare();
      }

      if (stepInBar % 2 === 0) {
         playHat();
      }

      playChipLead(leadNote, 0.14, 0.06);

      if (stepInBar === 7) {
         playAmbientNote(chord[0] / 2, 0.4, 0.018);
      }

      musicStep++;
   }, 180);
}

function applyMasterVolume() {
   ensureAudio();
   const volume = isMuted ? 0 : masterVolume;
   masterGain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.01);
   muteToggle.innerText = isMuted ? "Sound: Off" : "Sound: On";
   volumeSlider.value = Math.round(masterVolume * 100);
}

function toggleMute() {
   isMuted = !isMuted;
   applyMasterVolume();
}

muteToggle.addEventListener("click", function () {
   bootAudio();
   toggleMute();
});

volumeSlider.addEventListener("input", function () {
   masterVolume = Number(this.value) / 100;
   if (masterVolume === 0) {
      isMuted = true;
   } else if (isMuted) {
      isMuted = false;
   }
   applyMasterVolume();
});

function bootAudio() {
   ensureAudio();
   startBackgroundMusic();
   applyMasterVolume();
}

function playButtonSound(color) {
   playTone(colorFrequencies[color], 0.16, "triangle", 0.09);
}

function playSequenceSound() {
   playTone(880, 0.08, "sine", 0.05);
}

function playSuccessSound() {
   playTone(659.25, 0.12, "triangle", 0.08);
   setTimeout(() => playTone(783.99, 0.12, "triangle", 0.08), 90);
}

function playErrorSound() {
   playTone(165, 0.24, "sawtooth", 0.1);
   setTimeout(() => playTone(123.47, 0.22, "sawtooth", 0.08), 120);
}

function updateHud(status) {
   stageValue.innerText = level;
   bestValue.innerText = bestScore;
   statusText.innerText = status;
}

document.addEventListener("keydown", function () {
   bootAudio();
   if(started == false){
        console.log("started");
        started = true;
      document.body.classList.remove("game-over");
        levelup();
    }
});

document.addEventListener("pointerdown", function () {
   bootAudio();
}, { once: true });

function btnflash(btn) {
     btn.classList.add("flash");
     btn.classList.add("pulse");
     setTimeout(function () {
        btn.classList.remove("flash");
        btn.classList.remove("pulse");
     }, 100);
}

function userflash(btn) {
     btn.classList.add("userflash");
     btn.classList.add("pulse");
     setTimeout(function () {
        btn.classList.remove("userflash");
        btn.classList.remove("pulse");
     }, 100);
}

function levelup() {
    userseq = [];
    level++;
    h2.innerText = `level ${level}`;
   updateHud("Watch");
    playSequenceSound();
    let randomidx = Math.floor(Math.random() * 4);
    let randomcolor = btns[randomidx];
    let randombtn = document.querySelector(`.${randomcolor}`);
    gameseq.push(randomcolor);
    console.log(gameseq);


    btnflash(randombtn);
 }

 function checkanswer(idx) {

       if(userseq[idx] == gameseq[idx]){
    if(userseq.length == gameseq.length){
      updateHud("Your turn");
         playSuccessSound();
         document.querySelector(".game-shell").classList.add("success-burst");
         setTimeout(function () {
            document.querySelector(".game-shell").classList.remove("success-burst");
         }, 500);
    setTimeout(levelup,1000);
        
        
 }
}
 else{
    bestScore = Math.max(bestScore, level - 1);
    updateHud("Game over");
      playErrorSound();
   h2.innerHTML = `Game Over,your score was <b>${level-1}</b><br> Press any key to restart`;
    document.body.classList.add("game-over");
   setTimeout(function () {
      document.body.classList.remove("game-over");
    }, 400);
   reset();

 }

 }
 function btnpress() {
    let btn = this;
   bootAudio();
    userflash(btn);
    let usercolor = btn.getAttribute("id");
    console.log(usercolor);
    userseq.push(usercolor);
    playButtonSound(usercolor);
    updateHud("Checking");
    checkanswer(userseq.length - 1);
 };

 let btnslist = document.querySelectorAll(".btn");
 for(btn of btnslist){
    btn.addEventListener("click", btnpress);
 }
 function reset() {
    gameseq = [];
    userseq = [];
    level = 0;
    started = false;
    updateHud("Ready");
    
 }

window.addEventListener("beforeunload", function () {
   if (backgroundMusicTimer) {
      clearInterval(backgroundMusicTimer);
      backgroundMusicTimer = null;
      backgroundMusicStarted = false;
   }
});