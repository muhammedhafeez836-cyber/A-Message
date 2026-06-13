/**
 * Birthday Card Interactive Script (Updated)
 * Features:
 *  - Web Audio API synthesized "Happy Birthday" music box & sound effects
 *  - Phase transitions & animations
 *  - Custom Confetti & Heart Particle Effects
 *  - Interactive Birthday Cake (tap/click candles to blow out)
 *  - Canvas Scratch-Off Card with VIP Relationship Coupons
 *  - Wax seal breaking & typewriter romantic note reveal
 */

// Global State
let currentStage = 1;
let synthAudioContext = null;
let musicTimeout = null;
let isMusicPlaying = false;

// Web Audio API Synthesizer & Sound Effects
let delayNode = null;
let delayFeedback = null;
let lowpassFilter = null;

function initAudio() {
  if (!synthAudioContext) {
    synthAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create lowpass filter to remove harsh metallic high frequencies
    lowpassFilter = synthAudioContext.createBiquadFilter();
    lowpassFilter.type = 'lowpass';
    lowpassFilter.frequency.setValueAtTime(650, synthAudioContext.currentTime); // Sweet warm cutoff
    
    // Create delay node for spacious music-box echoes
    delayNode = synthAudioContext.createDelay();
    delayNode.delayTime.setValueAtTime(0.4, synthAudioContext.currentTime);
    
    // Create feedback gain node
    delayFeedback = synthAudioContext.createGain();
    delayFeedback.gain.setValueAtTime(0.3, synthAudioContext.currentTime);
    
    // Route filter output straight to speakers
    lowpassFilter.connect(synthAudioContext.destination);
    
    // Feed filter into the delay line
    lowpassFilter.connect(delayNode);
    
    // Connect feedback loop
    delayNode.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    
    // Connect delay line to speakers
    delayNode.connect(synthAudioContext.destination);
  }
}

function playTone(freq, type, duration, volume = 0.1) {
  try {
    initAudio();
    if (synthAudioContext.state === 'suspended') {
      synthAudioContext.resume();
    }
    
    const osc = synthAudioContext.createOscillator();
    const gainNode = synthAudioContext.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, synthAudioContext.currentTime);
    
    // Smooth envelope: soft attack (0.04s) and gradual exponential decay
    gainNode.gain.setValueAtTime(0.0001, synthAudioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, synthAudioContext.currentTime + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, synthAudioContext.currentTime + duration);
    
    osc.connect(gainNode);
    
    // Route gain output through lowpass filter
    gainNode.connect(lowpassFilter);
    
    osc.start();
    osc.stop(synthAudioContext.currentTime + duration);
  } catch (e) {
    console.log("Audio play blocked or unsupported:", e);
  }
}

// Background Music Player (using the provided MP3 track)
const bgMusic = document.getElementById('bg-music');

function startBackgroundMusic() {
  initAudio();
  if (synthAudioContext && synthAudioContext.state === 'suspended') {
    synthAudioContext.resume();
  }
  
  isMusicPlaying = true;
  bgMusic.volume = 0.2; // Keep it low and pleasant, not too loud!
  bgMusic.play().catch(err => {
    console.log("Autoplay blocked by browser. Audio will play on first interaction.", err);
  });
  
  document.getElementById('music-toggle').classList.add('playing');
  document.getElementById('music-toggle').querySelector('.text').innerText = "Mute Music";
}

function stopBackgroundMusic() {
  isMusicPlaying = false;
  bgMusic.pause();
  document.getElementById('music-toggle').classList.remove('playing');
  document.getElementById('music-toggle').querySelector('.text').innerText = "Play Music";
}

// Toggle Music button listener
document.getElementById('music-toggle').addEventListener('click', () => {
  if (isMusicPlaying) {
    stopBackgroundMusic();
  } else {
    startBackgroundMusic();
  }
});

// Synthesized Sound Effect Presets
const soundEffects = {
  success: () => {
    playTone(523.25, 'sine', 0.1, 0.1); // C5
    setTimeout(() => playTone(659.25, 'sine', 0.1, 0.1), 80); // E5
    setTimeout(() => playTone(783.99, 'sine', 0.1, 0.1), 160); // G5
    setTimeout(() => playTone(1046.50, 'sine', 0.3, 0.1), 240); // C6
  },
  extinguish: () => {
    // Soft noise-like sound for blowing out candles
    playTone(400, 'sine', 0.1, 0.05);
    setTimeout(() => playTone(300, 'triangle', 0.2, 0.05), 50);
  },
  chestOpen: () => {
    const scale = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    scale.forEach((freq, idx) => {
      setTimeout(() => playTone(freq, 'triangle', 0.4, 0.08), idx * 100);
    });
  },
  bellChime: () => {
    playTone(880, 'sine', 1.5, 0.08); // A5
    setTimeout(() => playTone(1320, 'sine', 1.5, 0.08), 150); // E6
  }
};

// --- CONFETTI & HEART PARTICLES ---
const confettiCanvas = document.getElementById('confetti-canvas');
const ctxConfetti = confettiCanvas.getContext('2d');
let confettiParticles = [];
let animFrameConfetti = null;

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfettiCanvas);
resizeConfettiCanvas();

class ConfettiParticle {
  constructor(x, y, isHeart = false, speedScale = 1) {
    this.x = x;
    this.y = y;
    this.isHeart = isHeart;
    this.size = Math.random() * 8 + (isHeart ? 10 : 5);
    this.color = isHeart 
      ? `hsl(${Math.random() * 20 + 340}, 100%, ${Math.random() * 20 + 50}%)` // Rosy/Pink shades
      : `hsl(${Math.random() * 360}, 90%, 60%)`;
    this.speedX = (Math.random() * 6 - 3) * speedScale;
    this.speedY = (Math.random() * -6 - 3) * speedScale;
    this.gravity = 0.15;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = Math.random() * 0.1 - 0.05;
    this.opacity = 1;
    this.fade = Math.random() * 0.01 + 0.005;
  }

  draw() {
    ctxConfetti.save();
    ctxConfetti.translate(this.x, this.y);
    ctxConfetti.rotate(this.rotation);
    ctxConfetti.globalAlpha = this.opacity;
    ctxConfetti.fillStyle = this.color;

    if (this.isHeart) {
      ctxConfetti.beginPath();
      ctxConfetti.moveTo(0, 0);
      ctxConfetti.bezierCurveTo(-this.size/2, -this.size/2, -this.size, this.size/3, 0, this.size);
      ctxConfetti.bezierCurveTo(this.size, this.size/3, this.size/2, -this.size/2, 0, 0);
      ctxConfetti.fill();
    } else {
      ctxConfetti.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 1.5);
    }
    ctxConfetti.restore();
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.speedY += this.gravity;
    this.rotation += this.rotationSpeed;
    this.opacity -= this.fade;
  }
}

function updateConfetti() {
  ctxConfetti.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.update();
    p.draw();
    if (p.opacity <= 0 || p.y > confettiCanvas.height) {
      confettiParticles.splice(i, 1);
    }
  }
  
  if (confettiParticles.length > 0) {
    animFrameConfetti = requestAnimationFrame(updateConfetti);
  } else {
    cancelAnimationFrame(animFrameConfetti);
    animFrameConfetti = null;
  }
}

function triggerConfettiExplosion(count = 100, isHeart = false, x = null, y = null, speedScale = 1) {
  const startX = x !== null ? x : confettiCanvas.width / 2;
  const startY = y !== null ? y : confettiCanvas.height * 0.6;
  
  for (let i = 0; i < count; i++) {
    confettiParticles.push(new ConfettiParticle(
      startX + (Math.random() * 20 - 10),
      startY,
      isHeart || Math.random() > 0.6,
      speedScale
    ));
  }
  
  if (!animFrameConfetti) {
    updateConfetti();
  }
}

// Float background hearts
function createBackgroundHearts() {
  const bgContainer = document.getElementById('bg-hearts');
  const heartsCount = 15;
  const heartIcons = ['❤️', '💖', '💝', '✨', '💕', '🌸'];
  
  for (let i = 0; i < heartsCount; i++) {
    setTimeout(() => {
      const heart = document.createElement('div');
      heart.className = 'bg-heart';
      heart.innerText = heartIcons[Math.floor(Math.random() * heartIcons.length)];
      heart.style.left = `${Math.random() * 100}vw`;
      heart.style.fontSize = `${Math.random() * 24 + 12}px`;
      
      const duration = Math.random() * 8 + 8; // 8 to 16 seconds
      heart.style.animationDuration = `${duration}s`;
      heart.style.animationDelay = `${Math.random() * 5}s`;
      
      bgContainer.appendChild(heart);
      
      setTimeout(() => heart.remove(), duration * 1000 + 5000);
    }, i * 600);
  }
  
  setInterval(() => {
    const heart = document.createElement('div');
    heart.className = 'bg-heart';
    heart.innerText = heartIcons[Math.floor(Math.random() * heartIcons.length)];
    heart.style.left = `${Math.random() * 100}vw`;
    heart.style.fontSize = `${Math.random() * 24 + 12}px`;
    const duration = Math.random() * 8 + 8;
    heart.style.animationDuration = `${duration}s`;
    bgContainer.appendChild(heart);
    setTimeout(() => heart.remove(), duration * 1000 + 1000);
  }, 3000);
}
createBackgroundHearts();

// Stage transitions
function goToStage(stageNum) {
  const currentEl = document.getElementById(`stage-${currentStage}`);
  const nextEl = document.getElementById(`stage-${stageNum}`);
  
  currentEl.classList.remove('active');
  
  setTimeout(() => {
    currentStage = stageNum;
    nextEl.classList.add('active');
    
    // Stage-specific initializations
    if (stageNum === 3) {
      initScratchCard();
    }
  }, 600);
}

// --- STAGE 1: Treasure Chest ---
const chestZone = document.getElementById('chest-click-zone');
const chestElement = document.getElementById('chest-element');
const chestGlow = document.getElementById('chest-glow');
const videoContainer = document.getElementById('video-container');
const memeVideo = document.getElementById('meme-video');
const closeVideoBtn = document.getElementById('close-video');
const toStage2Btn = document.getElementById('to-stage-2');

let chestOpened = false;

chestZone.addEventListener('click', () => {
  if (chestOpened) return;
  chestOpened = true;
  
  // Play music on first interaction
  if (!isMusicPlaying) {
    startBackgroundMusic();
  }
  
  soundEffects.chestOpen();
  chestElement.classList.add('opened');
  chestGlow.classList.add('active');
  
  setTimeout(() => {
    videoContainer.classList.add('show');
    memeVideo.play().catch(err => {
      console.log("Muted video autoplay due to browser policies:", err);
      memeVideo.muted = true;
      memeVideo.play();
    });
    
    // Pause background music while video plays
    if (isMusicPlaying) {
      bgMusic.pause();
    }
    
    toStage2Btn.classList.remove('hidden');
    triggerConfettiExplosion(60);
  }, 1000);
});

closeVideoBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  memeVideo.pause();
  videoContainer.classList.remove('show');
  
  // Resume background music if it was playing
  if (isMusicPlaying) {
    bgMusic.play().catch(err => console.log("Music play blocked:", err));
  }
});

memeVideo.addEventListener('ended', () => {
  videoContainer.classList.remove('show');
  
  // Resume background music if it was playing
  if (isMusicPlaying) {
    bgMusic.play().catch(err => console.log("Music play blocked:", err));
  }
});

toStage2Btn.addEventListener('click', () => {
  memeVideo.pause();
  videoContainer.classList.remove('show');
  
  // Resume background music if it was playing
  if (isMusicPlaying) {
    bgMusic.play().catch(err => console.log("Music play blocked:", err));
  }
  
  goToStage(2);
});


// --- STAGE 2: Polaroid Memory Reveal ---
const polaroidClickZone = document.getElementById('polaroid-click-zone');
const blurOverlay = document.getElementById('blur-overlay');
const toStage3Btn = document.getElementById('to-stage-3');

let polaroidRevealed = false;

polaroidClickZone.addEventListener('click', () => {
  if (polaroidRevealed) return;
  polaroidRevealed = true;
  
  // Play chime sound
  soundEffects.bellChime();
  
  // Unblur overlay
  blurOverlay.classList.add('revealed');
  
  // Reveal "I love you" note
  document.getElementById('polaroid-sub-note').classList.add('show');
  
  // Confetti explosion from the Polaroid area
  const rect = polaroidClickZone.getBoundingClientRect();
  triggerConfettiExplosion(80, true, rect.left + rect.width / 2, rect.top + rect.height / 2);
  
  // Reveal continue button
  toStage3Btn.classList.remove('hidden');
});

toStage3Btn.addEventListener('click', () => {
  goToStage(3);
});


// --- STAGE 3: Scratch-Card Coupon ---
const scratchCanvas = document.getElementById('scratch-canvas');
const ctxScratch = scratchCanvas.getContext('2d');
const toStage4Btn = document.getElementById('to-stage-4');

let isScratching = false;
let scratchCompleted = false;

function initScratchCard() {
  const w = scratchCanvas.width;
  const h = scratchCanvas.height;
  
  // Fill with a gorgeous gold metallic gradient
  const grad = ctxScratch.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#cca000');
  grad.addColorStop(0.3, '#ffd700');
  grad.addColorStop(0.5, '#fff099');
  grad.addColorStop(0.7, '#ffd700');
  grad.addColorStop(1, '#9e7d00');
  
  ctxScratch.fillStyle = grad;
  ctxScratch.fillRect(0, 0, w, h);
  
  // Draw helper instructions on gold foil
  ctxScratch.font = '800 20px "Outfit", sans-serif';
  ctxScratch.fillStyle = '#4a0e4e';
  ctxScratch.textAlign = 'center';
  ctxScratch.textBaseline = 'middle';
  ctxScratch.fillText('SCRATCH WITH LOVE ❤️', w / 2, h / 2 - 10);
  
  ctxScratch.font = '400 13px "Outfit", sans-serif';
  ctxScratch.fillStyle = 'rgba(74, 14, 78, 0.7)';
  ctxScratch.fillText('(Rub to reveal coupons)', w / 2, h / 2 + 15);
}

function getScratchCoords(e) {
  const rect = scratchCanvas.getBoundingClientRect();
  const scaleX = scratchCanvas.width / rect.width;
  const scaleY = scratchCanvas.height / rect.height;
  
  let clientX, clientY;
  
  if (e.touches && e.touches.length > 0) {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  } else {
    clientX = e.clientX;
    clientY = e.clientY;
  }
  
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function scratch(e) {
  if (!isScratching || scratchCompleted) return;
  
  const coords = getScratchCoords(e);
  
  ctxScratch.globalCompositeOperation = 'destination-out';
  ctxScratch.beginPath();
  ctxScratch.arc(coords.x, coords.y, 25, 0, Math.PI * 2);
  ctxScratch.fill();
  
  // Play tiny soft sparkle note occasionally
  if (Math.random() < 0.05) {
    playTone(1000 + Math.random() * 400, 'sine', 0.05, 0.02);
  }
}

// Math to calculate how much of the foil has been rubbed off
function checkScratchPercentage() {
  if (scratchCompleted) return;
  
  const w = scratchCanvas.width;
  const h = scratchCanvas.height;
  const imgData = ctxScratch.getImageData(0, 0, w, h);
  const pixels = imgData.data;
  
  let clearedCount = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] === 0) {
      clearedCount++;
    }
  }
  
  const percentCleared = (clearedCount / (pixels.length / 4)) * 100;
  
  if (percentCleared > 48) {
    scratchCompleted = true;
    
    // Soft fade transition out of scratch canvas cover
    scratchCanvas.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
    scratchCanvas.style.opacity = '0';
    scratchCanvas.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
      scratchCanvas.style.display = 'none';
    }, 800);
    
    // Unlock envelope button!
    soundEffects.success();
    triggerConfettiExplosion(100);
    toStage4Btn.classList.remove('hidden');
  }
}

// Scratch event triggers
scratchCanvas.addEventListener('mousedown', (e) => { isScratching = true; scratch(e); });
scratchCanvas.addEventListener('mousemove', scratch);
window.addEventListener('mouseup', () => {
  if (isScratching) {
    isScratching = false;
    checkScratchPercentage();
  }
});

scratchCanvas.addEventListener('touchstart', (e) => { e.preventDefault(); isScratching = true; scratch(e); }, { passive: false });
scratchCanvas.addEventListener('touchmove', (e) => { e.preventDefault(); scratch(e); }, { passive: false });
window.addEventListener('touchend', () => {
  if (isScratching) {
    isScratching = false;
    checkScratchPercentage();
  }
});

toStage4Btn.addEventListener('click', () => {
  goToStage(4);
});


// --- STAGE 4: Envelope & Typed Letter ---
const envelopeZone = document.getElementById('envelope-click-zone');
const sealHint = document.getElementById('seal-hint');
const typingTextEl = document.getElementById('typing-letter-text');

let envelopeOpened = false;

const romanticNoteText = 
  "Happy Birthday 😊\n\n" +
  "Thank you for being my best friend, my biggest supporter, and the person who makes ordinary days feel special.\n\n" +
  "What more to give you since you already have me 😝\n\n" +
  "I love you ❤️";

function startTypingEffect() {
  let charIndex = 0;
  typingTextEl.innerHTML = "";
  
  function typeChar() {
    if (charIndex < romanticNoteText.length) {
      const char = romanticNoteText.charAt(charIndex);
      if (char === '\n') {
        typingTextEl.innerHTML += "<br>";
      } else {
        typingTextEl.innerHTML += char;
      }
      charIndex++;
      
      // Emit floating heart bubbles occasionally during typing
      if (charIndex % 10 === 0) {
        triggerConfettiExplosion(6, true, null, null, 0.6);
        playTone(750 + Math.random() * 200, 'sine', 0.25, 0.03);
      }
      
      setTimeout(typeChar, 70);
    } else {
      // Finished typing, celebrate!
      triggerConfettiExplosion(150, true);
      // Continuous background heart fountain
      setInterval(() => {
        if (currentStage === 4) {
          triggerConfettiExplosion(8, true, null, null, 0.5);
        }
      }, 2000);
      
      // Reveal final surprise button after a short delay
      setTimeout(() => {
        document.getElementById('to-stage-5').classList.remove('hidden');
      }, 1500);
    }
  }
  
  setTimeout(typeChar, 1000);
}

envelopeZone.addEventListener('click', () => {
  if (envelopeOpened) return;
  envelopeOpened = true;
  
  soundEffects.bellChime();
  envelopeZone.classList.add('opened');
  sealHint.style.display = 'none';
  
  startTypingEffect();
});

// Autoplay attempt on page load (with fallback for browser policies)
(() => {
  bgMusic.volume = 0.2; // Pleasant low volume
  
  const playPromise = bgMusic.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      isMusicPlaying = true;
      document.getElementById('music-toggle').classList.add('playing');
      document.getElementById('music-toggle').querySelector('.text').innerText = "Mute Music";
    }).catch(error => {
      console.log("Autoplay blocked. Registering click handler to play on first user interaction.");
      
      // Play on first interaction anywhere on page
      const playOnFirstInteraction = () => {
        if (!isMusicPlaying) {
          startBackgroundMusic();
        }
        document.removeEventListener('click', playOnFirstInteraction);
        document.removeEventListener('touchstart', playOnFirstInteraction);
      };
      document.addEventListener('click', playOnFirstInteraction);
      document.addEventListener('touchstart', playOnFirstInteraction);
    });
  }
})();

// --- STAGE 5: LEGO Rose Reveal ---
document.getElementById('to-stage-5').addEventListener('click', () => {
  goToStage(5);
  // Big confetti splash!
  setTimeout(() => {
    soundEffects.success();
    triggerConfettiExplosion(120);
    
    // Heart fountain on the final stage
    setInterval(() => {
      if (currentStage === 5) {
        triggerConfettiExplosion(8, true, null, null, 0.5);
      }
    }, 1500);
  }, 500);
});
