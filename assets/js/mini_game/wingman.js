// Wingman System (Level 3+)
let wingmanLeft = null;
let wingmanRight = null;
let wingmanSpawnTimer = null;
let wingmanPowerupTimer = null;
let wingmanPowerupActive = false;

const WINGMAN_OFFSET_X = 50; // Distance from player (reduced from 80)
const WINGMAN_OFFSET_Y = 10; // Vertical offset (reduced from 25)
const WINGMAN_FIRE_RATE = 800; // ms between shots

function initWingmanSystem() {
  // Start wingman spawn timer (Level 3+, every 60 seconds)
  if (typeof currentLevel !== "undefined" && currentLevel >= 3) {
    scheduleWingmanSpawn();
  }
}

function scheduleWingmanSpawn() {
  if (!isGameMode) return;
  
  wingmanSpawnTimer = setTimeout(() => {
    if (isGameMode && currentLevel >= 3) {
      spawnWingmanPowerup();
    }
  }, 60000); // 60 seconds
}

function spawnWingmanPowerup() {
  if (!isGameMode) return;
  
  const powerupDiv = document.getElementById('wingman-powerup-spawn');
  const timerElem = document.getElementById('wingman-timer');
  const innerDiv = document.getElementById('wingman-powerup-inner');
  
  // Random position (avoid UI areas)
  const margin = 100;
  const uiTopMargin = 120; // Avoid top UI
  const uiBottomMargin = 100; // Avoid bottom UI
  
  const randomX = margin + Math.random() * (window.innerWidth - 2 * margin);
  const randomY = uiTopMargin + Math.random() * (window.innerHeight - uiTopMargin - uiBottomMargin);
  
  powerupDiv.style.left = randomX + 'px';
  powerupDiv.style.top = randomY + 'px';
  powerupDiv.style.transform = 'translate(-50%, -50%)';
  
  powerupDiv.classList.remove('hidden');
  wingmanPowerupActive = true;
  
  // Spawn animation
  innerDiv.style.transform = 'scale(0)';
  innerDiv.style.opacity = '0';
  setTimeout(() => {
    innerDiv.style.transition = 'all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)';
    innerDiv.style.transform = 'scale(1)';
    innerDiv.style.opacity = '1';
  }, 50);
  
  let timeLeft = 15;
  timerElem.textContent = timeLeft;
  
  wingmanPowerupTimer = setInterval(() => {
    timeLeft--;
    timerElem.textContent = timeLeft;
    
    if (timeLeft <= 3) {
      timerElem.classList.add('text-red-500');
      innerDiv.classList.add('animate-pulse');
    }
    
    if (timeLeft <= 0) {
      hideWingmanPowerup();
    }
  }, 1000);
  
  // Start checking for auto-collection
  checkWingmanPowerupCollection();
}

function checkWingmanPowerupCollection() {
  if (!wingmanPowerupActive) return;
  
  // Don't collect during respawn or when invulnerable
  if (planeDestroyed || airplane.classList.contains('blinking')) {
    requestAnimationFrame(checkWingmanPowerupCollection);
    return;
  }
  
  const powerupDiv = document.getElementById('wingman-powerup-spawn');
  const powerupRect = powerupDiv.getBoundingClientRect();
  const powerupCX = (powerupRect.left + powerupRect.right) / 2;
  const powerupCY = (powerupRect.top + powerupRect.bottom) / 2;
  
  const planeRect = airplane.getBoundingClientRect();
  const planeCX = (planeRect.left + planeRect.right) / 2;
  const planeCY = (planeRect.top + planeRect.bottom) / 2;
  
  const dist = Math.hypot(powerupCX - planeCX, powerupCY - planeCY);
  
  if (dist < 60) {
    // Auto-collect!
    activateWingman();
  } else {
    requestAnimationFrame(checkWingmanPowerupCollection);
  }
}

function hideWingmanPowerup() {
  const powerupDiv = document.getElementById('wingman-powerup-spawn');
  const innerDiv = document.getElementById('wingman-powerup-inner');
  const timerElem = document.getElementById('wingman-timer');
  
  innerDiv.style.transition = 'all 0.3s ease-out';
  innerDiv.style.transform = 'scale(0)';
  innerDiv.style.opacity = '0';
  
  setTimeout(() => {
    powerupDiv.classList.add('hidden');
    timerElem.classList.remove('text-red-500');
    innerDiv.classList.remove('animate-pulse');
    innerDiv.onclick = null;
  }, 300);
  
  clearInterval(wingmanPowerupTimer);
  wingmanPowerupActive = false;
  
  // Schedule next spawn
  scheduleWingmanSpawn();
}

function activateWingman() {
  hideWingmanPowerup();
  
  // Check current state
  const leftAlive = wingmanLeft && document.body.contains(wingmanLeft);
  const rightAlive = wingmanRight && document.body.contains(wingmanRight);
  
  if (leftAlive && rightAlive) {
    // Both alive: upgrade fire rate
    upgradeWingmen();
  } else if (leftAlive || rightAlive) {
    // One alive: spawn the missing one
    if (!leftAlive) createWingman('left');
    if (!rightAlive) createWingman('right');
  } else {
    // None alive: spawn both
    createWingman('left');
    createWingman('right');
  }
  
  // Update UI
  updateWingmanUI();
}

function createWingman(side) {
  // If PixiJS is active, create PixiJS wingman
  if (typeof isPixiActive !== 'undefined' && isPixiActive() && typeof createPixiWingman !== 'undefined') {
    const pixiWingman = createPixiWingman(side);
    
    if (side === 'left') {
      wingmanLeft = pixiWingman;
    } else {
      wingmanRight = pixiWingman;
    }
    
    // Spawn effect still uses DOM for visual feedback
    const playerX = typeof airplaneX !== 'undefined' ? airplaneX : window.innerWidth / 2;
    const playerY = typeof airplaneY !== 'undefined' ? airplaneY : window.innerHeight / 2;
    createWingmanSpawnEffect(playerX, playerY);
    
    return pixiWingman;
  }
  
  // Otherwise use DOM-based wingman
  const wingman = document.createElement('div');
  wingman.classList.add('wingman', `wingman-${side}`);
  wingman.style.position = 'fixed';
  wingman.style.zIndex = '5500';
  wingman.style.pointerEvents = 'none';
  wingman.style.transition = 'none';
  
  const img = document.createElement('img');
  img.src = 'assets/images/mini_game/final/purple_plane.png';
  img.style.width = '32px';
  img.style.height = '26px';
  img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
  img.style.borderRadius = '4px';
  img.classList.add('wingman-glow');
  
  wingman.appendChild(img);
  document.body.appendChild(wingman);
  
  if (side === 'left') {
    wingmanLeft = wingman;
  } else {
    wingmanRight = wingman;
  }
  
  // Initial position setup
  const planeRect = airplane.getBoundingClientRect();
  const planeCX = (planeRect.left + planeRect.right) / 2;
  const planeCY = (planeRect.top + planeRect.bottom) / 2;
  
  // Calculate initial offset based on player rotation
  const angleRad = directAngle * Math.PI / 180;
  const perpAngleRad = angleRad + (side === 'left' ? -Math.PI/2 : Math.PI/2);
  
  const initialX = planeCX + WINGMAN_OFFSET_X * Math.cos(perpAngleRad);
  const initialY = planeCY + WINGMAN_OFFSET_X * Math.sin(perpAngleRad) + WINGMAN_OFFSET_Y;
  
  wingman.style.left = initialX + 'px';
  wingman.style.top = initialY + 'px';
  wingman.style.transform = `translate(-50%, -50%) rotate(${directAngle}deg)`;
  
  // Spawn effect
  createWingmanSpawnEffect(initialX, initialY);
  
  // Start movement and firing
  wingman.dataset.upgraded = 'false';
  startWingmanBehavior(wingman, side);
}

function createWingmanSpawnEffect(x, y) {
  const effect = document.createElement('div');
  effect.style.position = 'fixed';
  effect.style.left = x + 'px';
  effect.style.top = y + 'px';
  effect.style.width = '60px';
  effect.style.height = '60px';
  effect.style.border = '3px solid cyan';
  effect.style.borderRadius = '50%';
  effect.style.zIndex = '13000';
  effect.style.transform = 'translate(-50%, -50%) scale(0)';
  effect.style.opacity = '1';
  document.body.appendChild(effect);
  
  setTimeout(() => {
    effect.style.transition = 'all 0.4s ease-out';
    effect.style.transform = 'translate(-50%, -50%) scale(3)';
    effect.style.opacity = '0';
  }, 50);
  
  setTimeout(() => effect.remove(), 450);
}

function startWingmanBehavior(wingman, side) {
  let lastFireTime = Date.now();
  
  function updatePosition() {
    if (!document.body.contains(wingman) || !isGameMode || planeDestroyed) return;
    
    const planeRect = airplane.getBoundingClientRect();
    const planeCX = (planeRect.left + planeRect.right) / 2;
    const planeCY = (planeRect.top + planeRect.bottom) / 2;
    
    // Calculate offset based on player rotation
    const angleRad = directAngle * Math.PI / 180;
    const perpAngleRad = angleRad + (side === 'left' ? -Math.PI/2 : Math.PI/2);
    
    const targetX = planeCX + WINGMAN_OFFSET_X * Math.cos(perpAngleRad);
    const targetY = planeCY + WINGMAN_OFFSET_X * Math.sin(perpAngleRad) + WINGMAN_OFFSET_Y;
    
    wingman.style.left = targetX + 'px';
    wingman.style.top = targetY + 'px';
    
    // Rotation to match player
    wingman.style.transform = `translate(-50%, -50%) rotate(${directAngle}deg)`;
    
    // Fire bullets
    const fireRate = wingman.dataset.upgraded === 'true' ? WINGMAN_FIRE_RATE / 2 : WINGMAN_FIRE_RATE;
    const now = Date.now();
    if (now - lastFireTime >= fireRate) {
      fireWingmanBullet(targetX, targetY, directAngle);
      lastFireTime = now;
    }
    
    requestAnimationFrame(updatePosition);
  }
  
  requestAnimationFrame(updatePosition);
}

function fireWingmanBullet(x, y, angle) {
  const bullet = document.createElement('div');
  bullet.classList.add('wingman-bullet');
  bullet.style.position = 'fixed';
  bullet.style.width = '6px';
  bullet.style.height = '6px';
  bullet.style.borderRadius = '50%';
  bullet.style.background = 'radial-gradient(circle, #00ffff 0%, #00d4ff 100%)';
  bullet.style.boxShadow = '0 0 8px #00ffff, 0 0 12px #00d4ff';
  bullet.style.left = x + 'px';
  bullet.style.top = y + 'px';
  bullet.style.zIndex = '5800';
  bullet.style.pointerEvents = 'none';
  document.body.appendChild(bullet);
  
  const angleRad = angle * Math.PI / 180;
  let bulletX = x;
  let bulletY = y;
  const speed = 8; // Fast bullets
  
  function moveBullet() {
    if (!document.body.contains(bullet)) return;
    
    bulletX += speed * Math.cos(angleRad);
    bulletY += speed * Math.sin(angleRad);
    
    bullet.style.left = bulletX + 'px';
    bullet.style.top = bulletY + 'px';
    
    // Off-screen cleanup
    if (bulletX < -50 || bulletX > window.innerWidth + 50 ||
        bulletY < -50 || bulletY > window.innerHeight + 50) {
      bullet.remove();
      return;
    }
    
    // Collision with enemies
    checkWingmanBulletCollisions(bullet, bulletX, bulletY);
    
    requestAnimationFrame(moveBullet);
  }
  
  requestAnimationFrame(moveBullet);
}

function checkWingmanBulletCollisions(bullet, bulletX, bulletY) {
  if (!document.body.contains(bullet)) return;
  
  // Check meteors
  const meteors = [...document.querySelectorAll('.meteor:not([data-type])')];
  for (const meteor of meteors) {
    if (!document.body.contains(meteor)) continue;
    const rect = meteor.getBoundingClientRect();
    const centerX = (rect.left + rect.right) / 2;
    const centerY = (rect.top + rect.bottom) / 2;
    const dist = Math.hypot(bulletX - centerX, bulletY - centerY);
    
    if (dist < 30) {
      triggerExplosion(centerX, centerY, "cyan");
      bullet.remove();
      meteor.remove();
      if (isGameMode) {
        score += 5;
        scoreValueElem.textContent = score.toString();
      }
      return;
    }
  }
  
  // Check enemy planes
  const planes = [...document.querySelectorAll('img[data-type="plane"]')];
  for (const plane of planes) {
    if (!document.body.contains(plane)) continue;
    const rect = plane.getBoundingClientRect();
    const centerX = (rect.left + rect.right) / 2;
    const centerY = (rect.top + rect.bottom) / 2;
    const dist = Math.hypot(bulletX - centerX, bulletY - centerY);
    
    if (dist < 30) {
      triggerExplosion(centerX, centerY, "orange");
      bullet.remove();
      plane.remove();
      if (currentPlanes > 0) currentPlanes--;
      if (isGameMode) {
        score += 20;
        scoreValueElem.textContent = score.toString();
      }
      return;
    }
  }
  
  // Check missiles
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  for (const missile of missiles) {
    if (!document.body.contains(missile)) continue;
    const rect = missile.getBoundingClientRect();
    const centerX = (rect.left + rect.right) / 2;
    const centerY = (rect.top + rect.bottom) / 2;
    const dist = Math.hypot(bulletX - centerX, bulletY - centerY);
    
    if (dist < 25) {
      triggerExplosion(centerX, centerY, "red");
      bullet.remove();
      missile.remove();
      if (currentMissiles > 0) currentMissiles--;
      if (isGameMode) {
        score += 15;
        scoreValueElem.textContent = score.toString();
      }
      return;
    }
  }
}

function upgradeWingmen() {
  if (wingmanLeft) wingmanLeft.dataset.upgraded = 'true';
  if (wingmanRight) wingmanRight.dataset.upgraded = 'true';
  
  // Visual feedback
  const planeRect = airplane.getBoundingClientRect();
  const centerX = (planeRect.left + planeRect.right) / 2;
  const centerY = (planeRect.top + planeRect.bottom) / 2;
  
  const upgradeText = document.createElement('div');
  upgradeText.textContent = '⚡ WINGMEN UPGRADED! ⚡';
  upgradeText.style.position = 'fixed';
  upgradeText.style.left = centerX + 'px';
  upgradeText.style.top = (centerY - 80) + 'px';
  upgradeText.style.transform = 'translate(-50%, -50%)';
  upgradeText.style.fontSize = '24px';
  upgradeText.style.fontWeight = 'bold';
  upgradeText.style.color = '#00ffff';
  upgradeText.style.textShadow = '0 0 10px cyan, 0 0 20px cyan';
  upgradeText.style.zIndex = '15000';
  upgradeText.style.pointerEvents = 'none';
  document.body.appendChild(upgradeText);
  
  setTimeout(() => {
    upgradeText.style.transition = 'all 1s ease-out';
    upgradeText.style.opacity = '0';
    upgradeText.style.transform = 'translate(-50%, -150%)';
  }, 100);
  
  setTimeout(() => upgradeText.remove(), 1100);
}

function destroyWingman(wingman) {
  if (!wingman) return;
  
  // Check if it's a PixiJS wingman
  if (wingman.userData && wingman.userData.type === 'wingman') {
    // PixiJS wingman - already handled by damagePixiWingman
    if (wingman === wingmanLeft) wingmanLeft = null;
    if (wingman === wingmanRight) wingmanRight = null;
    updateWingmanUI();
    return;
  }
  
  // DOM wingman
  if (!document.body.contains(wingman)) return;
  
  const rect = wingman.getBoundingClientRect();
  const centerX = (rect.left + rect.right) / 2;
  const centerY = (rect.top + rect.bottom) / 2;
  
  triggerExplosion(centerX, centerY, "cyan");
  wingman.remove();
  
  if (wingman === wingmanLeft) wingmanLeft = null;
  if (wingman === wingmanRight) wingmanRight = null;
  
  updateWingmanUI();
}

function destroyAllWingmen() {
  if (wingmanLeft) destroyWingman(wingmanLeft);
  if (wingmanRight) destroyWingman(wingmanRight);
}

function updateWingmanUI() {
  const section = document.getElementById('wingman-section');
  const leftUI = document.getElementById('wingman-left').querySelector('div');
  const rightUI = document.getElementById('wingman-right').querySelector('div');
  
  // Only show UI when wingmen are active
  const hasWingmen = (wingmanLeft && document.body.contains(wingmanLeft)) || 
                     (wingmanRight && document.body.contains(wingmanRight));
  
  if (currentLevel >= 3 && isGameMode && hasWingmen) {
    section.classList.remove('hidden');
  } else {
    section.classList.add('hidden');
    return;
  }
  
  // Update left wingman (check both DOM and PixiJS)
  const leftExists = wingmanLeft && (wingmanLeft.userData ? wingmanLeft.parent : document.body.contains(wingmanLeft));
  if (leftExists) {
    leftUI.innerHTML = '<span class="text-2xl">✈</span>';
    leftUI.classList.remove('opacity-30');
    leftUI.classList.add('border-cyan-400', 'bg-cyan-500/20');
  } else {
    leftUI.innerHTML = '<span class="text-2xl opacity-30">✈</span>';
    leftUI.classList.add('opacity-30');
    leftUI.classList.remove('border-cyan-400', 'bg-cyan-500/20');
  }
  
  // Update right wingman (check both DOM and PixiJS)
  const rightExists = wingmanRight && (wingmanRight.userData ? wingmanRight.parent : document.body.contains(wingmanRight));
  if (rightExists) {
    rightUI.innerHTML = '<span class="text-2xl">✈</span>';
    rightUI.classList.remove('opacity-30');
    rightUI.classList.add('border-cyan-400', 'bg-cyan-500/20');
  } else {
    rightUI.innerHTML = '<span class="text-2xl opacity-30">✈</span>';
    rightUI.classList.add('opacity-30');
    rightUI.classList.remove('border-cyan-400', 'bg-cyan-500/20');
  }
}

function applyShieldToWingmen() {
  // Visual effect: add shield glow to wingmen
  if (wingmanLeft && document.body.contains(wingmanLeft)) {
    const img = wingmanLeft.querySelector('img');
    img.style.filter = 'drop-shadow(0 0 15px #a855f7) drop-shadow(0 0 25px rgba(168, 85, 247, 0.6)) hue-rotate(180deg)';
  }
  if (wingmanRight && document.body.contains(wingmanRight)) {
    const img = wingmanRight.querySelector('img');
    img.style.filter = 'drop-shadow(0 0 15px #a855f7) drop-shadow(0 0 25px rgba(168, 85, 247, 0.6)) hue-rotate(180deg)';
  }
}

function removeShieldFromWingmen() {
  if (wingmanLeft && document.body.contains(wingmanLeft)) {
    const img = wingmanLeft.querySelector('img');
    img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
  }
  if (wingmanRight && document.body.contains(wingmanRight)) {
    const img = wingmanRight.querySelector('img');
    img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
  }
}

function stopWingmanSystem() {
  clearTimeout(wingmanSpawnTimer);
  clearInterval(wingmanPowerupTimer);
  hideWingmanPowerup();
  destroyAllWingmen();
  updateWingmanUI();
}
