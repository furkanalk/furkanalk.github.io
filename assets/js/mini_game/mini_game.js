const countdownOverlay = document.getElementById('countdown-overlay');
const countdownLabel = document.getElementById('countdown-label');

let gameIsLive = false;
const uiPanel = document.getElementById('ui-panel');

let purpleOrbCount = 0;
const purpleOrbContainer = document.getElementById('purple-orb-container');
const maxUltimateLabel = document.getElementById('max-ultimate-label');

let flareCount = 0;
const flareContainer = document.getElementById('flare-container');

const miniGameLink = document.getElementById('mini-game');
miniGameLink.addEventListener('click', (e) => {
  e.preventDefault();
  activateMiniGame();
});

function activateMiniGame() {
  websiteMode = false;
  stopMeteorSpawn();
  clearExistingObjects();
  doCountdown(() => {
    prepareMiniGameUI();
  });
}

function doCountdown(callback) {
  countdownOverlay.style.display = 'flex';
  let count = 3;
  countdownLabel.textContent = count.toString();
  countdownLabel.classList.remove('animate-countdown');
  
  const intv = setInterval(() => {
    count--;
    if (count > 0) {
      countdownLabel.textContent = count.toString();
      // Trigger animation restart
      countdownLabel.classList.remove('animate-countdown');
      void countdownLabel.offsetWidth; // Force reflow
      countdownLabel.classList.add('animate-countdown');
    } else {
      countdownLabel.textContent = 'GO!';
      countdownLabel.classList.remove('animate-countdown');
      void countdownLabel.offsetWidth;
      countdownLabel.classList.add('animate-countdown');
      
      setTimeout(() => {
        clearExistingObjects();
        clearInterval(intv);
        countdownOverlay.style.display = 'none';
        callback();
      }, 800);
    }
  }, 1000);
}

function prepareMiniGameUI() {
  const menu = document.getElementById('menu');
  const mainContent = document.querySelector('main');

  if (menu) menu.style.display = 'none';
  if (mainContent) mainContent.style.display = 'none';

  const pageWrapper = document.getElementById('page-wrapper');
  pageWrapper.style.zIndex = '0';
  pageWrapper.classList.add('game-mode');
  isGameMode = true;
  scoreValueElem.textContent = '0';
  const uiPanel = document.getElementById('ui-panel');
  uiPanel.classList.remove('hidden');
  
  const tutorialBtn = document.getElementById('tutorial-btn');
  tutorialBtn.classList.remove('hidden');
  
  // Hide theme toggle in game mode
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.classList.add('hidden');

  purpleOrbContainer.innerHTML = '';
  purpleOrbContainer.style.display = 'flex';
  purpleOrbCount = 0;
  maxUltimateLabel.style.display = 'none';
  document.getElementById('purple-bar-outer').style.display = 'block';
  document.getElementById('purple-bar-inner').style.width = '0%';

  heartCount = 0;
  updateHeartDisplay();

  flareCount = 0;
  updateFlareUI();

  currentLevel = 1;
  //levelLabel.style.display = 'none';

  currentMissiles = 0;
  currentPlanes = 0;

  score = 0;
  nextOrbScore = 100;
  
  //startGameTime();
  startGameTimers();
  isGameLive = false;
  
  // Initialize PixiJS for high-performance rendering
  if (typeof initPixiGame !== 'undefined') {
    initPixiGame();
    createPixiPlayer(); // Create player sprite
  }
  
  startSpawns();
  
  // Initialize wingman system (Level 3+)
  updateWingmanUI();
  if (currentLevel >= 3) {
    initWingmanSystem();
  }
}

function clearExistingObjects() {
  const allObjs = document.querySelectorAll('.meteor', '.plane', '.missile', '.powerup', '.flare', '.heart');
  allObjs.forEach(o => o.remove());
}

const playAgainBtn = document.getElementById('play-again-btn');
playAgainBtn.addEventListener('click', () => {
  gameOverlay.classList.add('hidden');
  clearExistingObjects();
  planeDestroyed = false;
  respawnPlayerPlane(true); // Skip respawn alert on restart
  doCountdown(() => {
    prepareMiniGameUI();
  });
});

const exitGameBtn = document.getElementById('exit-game-btn');
exitGameBtn.addEventListener('click', () => {
  isGameMode = false;
  websiteMode = true;

  planeDestroyed = false;
  respawnPlayerPlane(true); // Skip respawn alert on exit

  planeShieldElem.style.display = 'none';
  planeHasShield = false;

  uiPanel.classList.add('hidden');
  const tutorialBtn = document.getElementById('tutorial-btn');
  tutorialBtn.classList.add('hidden');
  
  // Show theme toggle again
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.classList.remove('hidden');
  
  gameOverlay.classList.add('hidden');
  stopGameTimers();
  stopMissileSpawn();
  stopPowerupSpawn();
  stopWingmanSystem();
  resetUpgrades();
  
  // Destroy PixiJS game
  if (typeof destroyPixiGame !== 'undefined') {
    destroyPixiGame();
  }
  
  // stopEnemyPlaneSpawn();

  document.getElementById('purple-bar-outer').style.display = 'none';
  document.getElementById('purple-bar-inner').style.width = '0%';
  purpleOrbContainer.innerHTML = '';
  purpleOrbContainer.style.display = 'none';
  maxUltimateLabel.style.display = 'none';

  heartCount = 0;
  updateHeartDisplay();

  flareCount = 0;
  updateFlareUI();

  currentLevel = 1;
  levelLabel.style.display = 'none';

  const menu = document.getElementById('menu');
  const mainContent = document.querySelector('main');

  if (menu) menu.style.display = '';
  if (mainContent) mainContent.style.display = '';

  startMeteorSpawn();
  const pageWrapper = document.getElementById('page-wrapper');
  pageWrapper.style.zIndex = '8000';
  pageWrapper.classList.remove('game-mode');
});


let nextOrbScore = 100;

setInterval(() => {
  if (isGameMode && !planeDestroyed) {
    score++;
    gameTime++;
    checkLevelUp();
    updateLevelLabel();

    const barOuter = document.getElementById('purple-bar-outer');
    const barInner = document.getElementById('purple-bar-inner');
    barOuter.style.display = 'block';

    let currentCycleScore = score - (nextOrbScore - 100);
    if (currentCycleScore < 0) currentCycleScore = 0;
    let orbProgress = (currentCycleScore / 100) * 100;
    // console.log("orbProgress: " + orbProgress)
    // console.log("nextOrbScore: " + nextOrbScore)
    barInner.style.width = orbProgress + '%';
    
    // Update percentage display
    const percentDisplay = document.getElementById('purple-bar-percent');
    if (percentDisplay) {
      percentDisplay.textContent = Math.floor(orbProgress);
    }

    if (score >= nextOrbScore && purpleOrbCount < 3) {
      setTimeout(() => {
        addPurpleOrb();
        barInner.style.width = '0%';
        nextOrbScore += 100;
      }, 500);
    }
  }
}, 1000);

function addPurpleOrb() {
  const orb = document.createElement('div');
  orb.style.width = '24px';
  orb.style.height = '24px';
  orb.style.borderRadius = '50%';
  orb.style.background = 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)';
  orb.style.boxShadow = '0 0 12px rgba(168, 85, 247, 0.8), inset 0 2px 4px rgba(255,255,255,0.3)';
  orb.style.border = '2px solid rgba(236, 72, 153, 0.6)';
  orb.style.animation = 'pulse 2s ease-in-out infinite';
  purpleOrbContainer.appendChild(orb);
  purpleOrbCount++;
  if (purpleOrbCount === 3) {
    maxUltimateLabel.style.display = 'block';
  } else {
    maxUltimateLabel.style.display = 'none';
  }
}

function updatePurpleOrbs() {
  purpleOrbContainer.innerHTML = '';
  for (let i = 0; i < purpleOrbCount; i++) {
    const orb = document.createElement('div');
    orb.style.width = '24px';
    orb.style.height = '24px';
    orb.style.borderRadius = '50%';
    orb.style.background = 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)';
    orb.style.boxShadow = '0 0 12px rgba(168, 85, 247, 0.8), inset 0 2px 4px rgba(255,255,255,0.3)';
    orb.style.border = '2px solid rgba(236, 72, 153, 0.6)';
    orb.style.animation = 'pulse 2s ease-in-out infinite';
    purpleOrbContainer.appendChild(orb);
  }
  
  // Show/hide ultimate hint based on orb count
  const ultimateHint = document.getElementById('ultimate-hint');
  if (ultimateHint) {
    if (purpleOrbCount > 0) {
      ultimateHint.classList.remove('hidden');
    } else {
      ultimateHint.classList.add('hidden');
    }
  }
  
  if (purpleOrbCount === 3) {
    maxUltimateLabel.style.display = 'block';
  } else {
    maxUltimateLabel.style.display = 'none';
  }
}

function updateFlareUI() {
  const flares = flareContainer.querySelectorAll('img');

  flares.forEach((img, index) => {
    if (index < flareCount) {
      img.src = 'assets/images/mini_game/final/flare.png';
      img.classList.remove('opacity-50');
    } else {
      img.src = 'assets/images/mini_game/placeholder/flare.png';
      img.classList.add('opacity-50');
    }
  });
}

document.addEventListener('click', (e) => {
  if (debugMode) return;
  if (isGameMode && !planeDestroyed && purpleOrbCount > 0) {
    purpleOrbCount--;
    updatePurpleOrbs();
    directionalPurpleWave();
  }
});

// Prevent right-click menu in game mode
document.addEventListener('contextmenu', (e) => {
  if (isGameMode) {
    e.preventDefault();
  }
});

function directionalPurpleWave() {
  // Uçağın merkezi
  const rect = airplane.getBoundingClientRect();
  const centerX = (rect.left + rect.right) / 2;
  const centerY = (rect.top + rect.bottom) / 2;
  const offset = 20;
  const directAngleRad = directAngle * Math.PI / 180;
  const noseX = centerX + offset * Math.cos(directAngleRad);
  const noseY = centerY + offset * Math.sin(directAngleRad);

  const wave = document.createElement('div');
  wave.style.position = 'fixed';
  wave.style.width = '1200px';
  wave.style.height = '1800px';
  wave.style.clipPath = 'polygon(50% 0%, 0% 100%, 100% 100%)';
  wave.style.background = 'rgba(200,0,255,0.3)';
  wave.style.zIndex = '12000';

  const offsetLeft = noseX - 600;
  const offsetTop = noseY;
  wave.style.left = offsetLeft + 'px';
  wave.style.top = offsetTop + 'px';

  let rotateDeg = directAngle - 90;
  wave.style.transformOrigin = '50% 0%';
  wave.style.transform = `rotate(${rotateDeg}deg)`;

  document.body.appendChild(wave);

  setTimeout(() => {
    wave.style.transition = 'opacity 1s ease-out';
    wave.style.opacity = '0';
  }, 50);
  setTimeout(() => wave.remove(), 1050);

  function rotatePoint(pt, angleRad) {
    return {
      x: pt.x * Math.cos(angleRad) - pt.y * Math.sin(angleRad),
      y: pt.x * Math.sin(angleRad) + pt.y * Math.cos(angleRad)
    };
  }
  const angleRadWave = rotateDeg * Math.PI / 180;
  const originLocal = { x: 600, y: 0 };
  const V1 = { x: 600, y: 0 };
  const V2 = { x: 0, y: 1800 };
  const V3 = { x: 1200, y: 1800 };

  function transformVertex(vertex) {
    let rel = { x: vertex.x - originLocal.x, y: vertex.y - originLocal.y };
    let rotated = rotatePoint(rel, angleRadWave);
    return { x: rotated.x + originLocal.x + offsetLeft, y: rotated.y + originLocal.y + offsetTop };
  }
  const globalV1 = transformVertex(V1);
  const globalV2 = transformVertex(V2);
  const globalV3 = transformVertex(V3);

  function pointInTriangle(p, a, b, c) {
    const areaOrig = Math.abs((a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / 2);
    const area1 = Math.abs((p.x * (a.y - b.y) + a.x * (b.y - p.y) + b.x * (p.y - a.y)) / 2);
    const area2 = Math.abs((p.x * (b.y - c.y) + b.x * (c.y - p.y) + c.x * (p.y - b.y)) / 2);
    const area3 = Math.abs((p.x * (c.y - a.y) + c.x * (a.y - p.y) + a.x * (p.y - c.y)) / 2);
    return Math.abs(area1 + area2 + area3 - areaOrig) < 1;
  }

  setTimeout(() => {
    const allObjs = [...document.querySelectorAll('.meteor, .missile, .plane, .enemy-fire-particle')];
    allObjs.forEach(m => {
      let r = m.getBoundingClientRect();
      let cx = (r.left + r.right) / 2;
      let cy = (r.top + r.bottom) / 2;
      const p = { x: cx, y: cy };
      if (pointInTriangle(p, globalV1, globalV2, globalV3)) {
        triggerExplosion(cx, cy, "purple");
        m.remove();
      }
    });
  }, 500);
}

document.addEventListener('keydown', (e) => {
  if (e.code === "Space" && isGameMode && !planeDestroyed && flareCount > 0) {
    e.preventDefault();
    flareCount--;
    updateFlareUI();
    createFlareParticles();
  }
});

function createFlareParticles() {
  const duration = 4000; // Reduced from 5000ms to 4000ms
  const intervalTime = 200; // Increased from 150ms to 200ms (less frequent)
  const startTime = Date.now();

  const emitter = setInterval(() => {
    if (planeDestroyed) {
      clearInterval(emitter);
      return;
    }

    const currentTime = Date.now();
    if (currentTime - startTime >= duration) {
      clearInterval(emitter);
      return;
    }
    
    // Only 1 particle per interval (reduced from 2)
    for (let i = 0; i < 1; i++) {
      const rect = airplane.getBoundingClientRect();
      const centerX = (rect.left + rect.right) / 2;
      const centerY = (rect.top + rect.bottom) / 2;
      const oppositeAngleRad = (directAngle + 180) * Math.PI / 180;

      const angleVariation = (Math.random() - 0.5) * (Math.PI / 12);
      const particleAngle = oppositeAngleRad + angleVariation;

      const offsetDist = 30;
      const startX = centerX + offsetDist * Math.cos(oppositeAngleRad);
      const startY = centerY + offsetDist * Math.sin(oppositeAngleRad);

      const randomExtra = Math.random() * 80; // 100 -> 80 (daha az yayılma)
      const extraX = randomExtra * Math.cos(particleAngle);
      const extraY = randomExtra * Math.sin(particleAngle);

      const orb = document.createElement('div');
      orb.classList.add("flare-particle");
      orb.style.position = 'fixed';
      orb.style.width = '7px'; // 8px -> 7px
      orb.style.height = '7px';
      orb.style.borderRadius = '50%';
      orb.style.background = 'rgba(23, 208, 240, 0.6)'; // 0.7 -> 0.6
      orb.style.left = (startX + extraX) + 'px';
      orb.style.top = (startY + extraY) + 'px';
      orb.style.opacity = '1';
      orb.style.willChange = 'transform, opacity'; // GPU acceleration
      document.body.appendChild(orb);

      setTimeout(() => {
        orb.style.transition = 'opacity 1.5s, transform 1.5s'; // 2s -> 1.5s
        const driftX = 15 * Math.cos(particleAngle); // 20 -> 15
        const driftY = 15 * Math.sin(particleAngle);
        orb.style.transform = `translate3d(${driftX}px, ${driftY}px, 0)`; // GPU acceleration
        orb.style.opacity = '0';
      }, 50);
      setTimeout(() => orb.remove(), 1550); // 2050 -> 1550
    }

  }, intervalTime);
}

function checkMissileFlareCollision() {
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  const flareParticles = [...document.querySelectorAll('.flare-particle')];

  missiles.forEach(m => {
    if (!document.body.contains(m)) return;
    
    let mr = m.getBoundingClientRect();
    let mCenterX = (mr.left + mr.right) / 2;
    let mCenterY = (mr.top + mr.bottom) / 2;
    
    let closestFlare = null;
    let closestDist = Infinity;
    
    // Find closest flare particle
    flareParticles.forEach(p => {
      if (!document.body.contains(p)) return;
      let pr = p.getBoundingClientRect();
      let pCenterX = (pr.left + pr.right) / 2;
      let pCenterY = (pr.top + pr.bottom) / 2;
      let dist = Math.hypot(mCenterX - pCenterX, mCenterY - pCenterY);
      
      if (dist < closestDist) {
        closestDist = dist;
        closestFlare = { x: pCenterX, y: pCenterY, element: p };
      }
    });
    
    // If flare is within 400px, redirect missile to it (increased from 200px)
    const FLARE_ATTRACTION_RADIUS = 400;
    const FLARE_DESTROY_RADIUS = 30;
    
    if (closestFlare && closestDist < FLARE_ATTRACTION_RADIUS) {
      // Redirect missile to flare
      const attractionStrength = Math.min(1, 1 - (closestDist / FLARE_ATTRACTION_RADIUS));
      
      // Get current missile position
      const currentX = parseFloat(m.style.left) || mCenterX;
      const currentY = parseFloat(m.style.top) || mCenterY;
      
      // Calculate angle to flare
      const angleToFlare = Math.atan2(closestFlare.y - currentY, closestFlare.x - currentX);
      
      // Get missile speed (from data attribute or default)
      const speed = parseFloat(m.getAttribute('data-speed')) || 2.5;
      
      // Apply full attraction force - missiles fully redirect to flares
      const newVx = Math.cos(angleToFlare) * speed;
      const newVy = Math.sin(angleToFlare) * speed;
      
      // Store new velocity
      m.setAttribute('data-vx', newVx);
      m.setAttribute('data-vy', newVy);
      m.setAttribute('data-distracted', 'true');
      
      // Visual indicator - make missile cyan when distracted
      m.style.filter = 'hue-rotate(180deg) brightness(1.2)';
      
      // If very close to flare, destroy missile
      if (closestDist < FLARE_DESTROY_RADIUS) {
        triggerExplosion(mCenterX, mCenterY, "cyan");
        m.remove();
        if (currentMissiles > 0) currentMissiles--;
        // Remove flare particle sometimes to create variety
        if (Math.random() > 0.5) {
          closestFlare.element.remove();
        }
      }
    } else {
      // Reset filter if no flare nearby
      if (m.getAttribute('data-distracted') === 'true') {
        m.style.filter = '';
        m.setAttribute('data-distracted', 'false');
        m.removeAttribute('data-vx');
        m.removeAttribute('data-vy');
      }
    }
  });

  requestAnimationFrame(checkMissileFlareCollision);
}

checkMissileFlareCollision();

// Feedback Email Functionality
const sendThanksBtn = document.getElementById('send-thanks-btn');
sendThanksBtn.addEventListener('click', () => {
  const playerName = document.getElementById('player-name').value.trim();
  const playerEmail = document.getElementById('player-email').value.trim();
  const playerFeedback = document.getElementById('player-feedback').value.trim();
  
  if (!playerName || !playerEmail) {
    alert('Please fill in your name and email!');
    return;
  }
  
  if (!playerEmail.includes('@')) {
    alert('Please enter a valid email address!');
    return;
  }
  
  if (!playerFeedback) {
    alert('Please share your feedback!');
    return;
  }
  
  sendFeedbackEmail(playerName, playerEmail, playerFeedback, score, gameTime, currentLevel);
});

function sendFeedbackEmail(name, email, feedback, finalScore, time, level) {
  const subject = encodeURIComponent('🎮 Purple Wings - Feedback from ' + name);
  const body = encodeURIComponent(
    `Hello Furkan!\n\n` +
    `I just completed Purple Wings and wanted to share my feedback!\n\n` +
    `Player Details:\n` +
    `Name: ${name}\n` +
    `Email: ${email}\n\n` +
    `Game Stats:\n` +
    `Final Score: ${finalScore}\n` +
    `Time Played: ${formatTime(time)}\n` +
    `Level Reached: ${level}\n\n` +
    `Feedback:\n` +
    `${feedback}\n\n` +
    `Best regards,\n${name}`
  );
  
  const mailtoLink = `mailto:furkanalkilic@outlook.com?subject=${subject}&body=${body}`;
  window.location.href = mailtoLink;
  
  // Show success message
  sendThanksBtn.textContent = '✅ Email Opened!';
  sendThanksBtn.disabled = true;
  sendThanksBtn.classList.remove('hover:from-yellow-500', 'hover:to-orange-500', 'hover:scale-105');
  sendThanksBtn.classList.add('opacity-70', 'cursor-not-allowed');
  
  setTimeout(() => {
    sendThanksBtn.textContent = 'Send Feedback 🚀';
    sendThanksBtn.disabled = false;
    sendThanksBtn.classList.add('hover:from-yellow-500', 'hover:to-orange-500', 'hover:scale-105');
    sendThanksBtn.classList.remove('opacity-70', 'cursor-not-allowed');
  }, 3000);
}