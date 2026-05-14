// Upgrade System for Player Plane
// Tracks fire, flare, and shield upgrades

// Upgrade levels
let fireUpgradeLevel = 0; // 0-3 (Level 1: single, Level 2: double, Level 3: tracking)
let flareUpgradeLevel = 0; // 0-3 (Level 1: 1 flare, Level 2: 2 flares, Level 3: 3 flares)
let shieldUpgradeLevel = 0; // 0 or 1 (hilal shield)

// Max upgrade levels
const MAX_FIRE_LEVEL = 3;
const MAX_FLARE_LEVEL = 3;
const MAX_SHIELD_LEVEL = 1;

// Auto-fire timer
let autoFireInterval = null;

// Flare auto-drop timer
let flareAutoDropInterval = null;

function processUpgrade() {
  // Calculate available upgrades
  const availableUpgrades = [];
  
  if (fireUpgradeLevel < MAX_FIRE_LEVEL) {
    availableUpgrades.push({ type: 'fire', chance: 0.45 });
  }
  if (flareUpgradeLevel < MAX_FLARE_LEVEL) {
    availableUpgrades.push({ type: 'flare', chance: 0.40 });
  }
  if (shieldUpgradeLevel < MAX_SHIELD_LEVEL) {
    availableUpgrades.push({ type: 'shield', chance: 0.15 });
  }
  
  if (availableUpgrades.length === 0) {
    return;
  }
  
  // Normalize chances if some upgrades are maxed
  const totalChance = availableUpgrades.reduce((sum, u) => sum + u.chance, 0);
  const rnd = Math.random() * totalChance;
  
  let cumulative = 0;
  for (const upgrade of availableUpgrades) {
    cumulative += upgrade.chance;
    if (rnd < cumulative) {
      applyUpgrade(upgrade.type);
      break;
    }
  }
}

function applyUpgrade(type) {
  if (type === 'fire') {
    fireUpgradeLevel++;
    showUpgradeMessage(`Fire Level ${fireUpgradeLevel}! 🔥`);
    startAutoFire();
  } else if (type === 'flare') {
    flareUpgradeLevel++;
    showUpgradeMessage(`Flare Auto-Drop Level ${flareUpgradeLevel}! ✨`);
    updateFlareAutoDrop();
  } else if (type === 'shield') {
    shieldUpgradeLevel = 1;
    showUpgradeMessage(`Shield Added! 🛡️`);
    activateHilalShield();
  }
  
  updatePowerLevelUI();
}

function showUpgradeMessage(text) {
  const msg = document.createElement('div');
  msg.style.position = 'fixed';
  msg.style.left = '50%';
  msg.style.top = '30%';
  msg.style.transform = 'translate(-50%, 0) scale(0)';
  msg.style.fontSize = '32px';
  msg.style.fontWeight = 'bold';
  msg.style.color = '#fff';
  msg.style.background = 'linear-gradient(135deg, rgba(234, 179, 8, 0.9), rgba(245, 158, 11, 0.9))';
  msg.style.padding = '16px 32px';
  msg.style.borderRadius = '16px';
  msg.style.border = '3px solid rgba(255, 255, 255, 0.4)';
  msg.style.boxShadow = '0 8px 32px rgba(234, 179, 8, 0.6)';
  msg.style.zIndex = '14000';
  msg.style.pointerEvents = 'none';
  msg.textContent = text;
  document.body.appendChild(msg);
  
  setTimeout(() => {
    msg.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
    msg.style.transform = 'translate(-50%, 0) scale(1)';
  }, 50);
  
  setTimeout(() => {
    msg.style.transition = 'all 0.5s ease-out';
    msg.style.transform = 'translate(-50%, -100px) scale(0.8)';
    msg.style.opacity = '0';
  }, 2000);
  
  setTimeout(() => msg.remove(), 2500);
}

function updateFlareAutoDrop() {
  // Clear existing interval
  if (flareAutoDropInterval) {
    clearInterval(flareAutoDropInterval);
  }
  
  if (flareUpgradeLevel === 0) return;
  
  // Always 15 seconds, but number of flares increases
  const dropInterval = 15000;
  
  flareAutoDropInterval = setInterval(() => {
    if (!isGameMode || planeDestroyed) return;
    
    // Drop flares behind the plane
    const planeRect = airplane.getBoundingClientRect();
    const planeCX = (planeRect.left + planeRect.right) / 2;
    const planeCY = (planeRect.top + planeRect.bottom) / 2;
    
    // Calculate position behind plane
    const angleRad = directAngle * Math.PI / 180;
    
    // Drop multiple flares based on level with random spread
    for (let i = 0; i < flareUpgradeLevel; i++) {
      // Random offset for more natural spread
      const randomSpreadX = (Math.random() - 0.5) * 40; // ±20px horizontal
      const randomSpreadY = (Math.random() - 0.5) * 40; // ±20px vertical
      const randomDistance = 20 + Math.random() * 20; // 20-40px behind
      
      const behindX = planeCX - randomDistance * Math.cos(angleRad) + randomSpreadX;
      const behindY = planeCY - randomDistance * Math.sin(angleRad) + randomSpreadY;
      
      setTimeout(() => createFlareParticleAt(behindX, behindY), i * 150);
    }
  }, dropInterval);
}

function createFlareParticleAt(x, y) {
  const orb = document.createElement('div');
  orb.classList.add("flare-particle");
  orb.style.position = 'fixed';
  orb.style.width = '8px';
  orb.style.height = '8px';
  orb.style.borderRadius = '50%';
  orb.style.background = 'rgba(23, 208, 240, 0.7)';
  orb.style.left = x + 'px';
  orb.style.top = y + 'px';
  orb.style.opacity = '1';
  orb.style.zIndex = '5000';
  orb.style.willChange = 'transform, opacity';
  document.body.appendChild(orb);
  
  setTimeout(() => {
    orb.style.transition = 'opacity 2s, transform 2s';
    orb.style.transform = `translate3d(0, 0, 0)`;
    orb.style.opacity = '0';
  }, 50);
  
  setTimeout(() => orb.remove(), 2050);
}

function activateHilalShield() {
  // Create hilal (crescent) shield in front of plane with animated effects
  const hilal = document.createElement('div');
  hilal.id = 'hilal-shield';
  hilal.style.position = 'fixed';
  hilal.style.width = '50px';
  hilal.style.height = '55px';
  hilal.style.zIndex = '5600';
  hilal.style.pointerEvents = 'none';
  
  // Cool purple crescent with animated glow and energy particles (straighter and longer)
  hilal.innerHTML = `
    <svg width="50" height="55" viewBox="0 0 50 55">
      <defs>
        <linearGradient id="hilalGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:rgba(168, 85, 247, 0.2);stop-opacity:1" />
          <stop offset="50%" style="stop-color:rgba(168, 85, 247, 0.8);stop-opacity:1" />
          <stop offset="100%" style="stop-color:rgba(168, 85, 247, 0.2);stop-opacity:1" />
        </linearGradient>
        <filter id="glowEffect">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <radialGradient id="energyGlow">
          <stop offset="0%" style="stop-color:rgba(168, 85, 247, 0.8);stop-opacity:1" />
          <stop offset="100%" style="stop-color:rgba(168, 85, 247, 0);stop-opacity:0" />
        </radialGradient>
      </defs>
      
      <!-- Outer glow pulse -->
      <circle cx="25" cy="27.5" r="22" fill="url(#energyGlow)" opacity="0.4">
        <animate attributeName="r" values="20;24;20" dur="1.5s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.4;0.6;0.4" dur="1.5s" repeatCount="indefinite"/>
      </circle>
      
      <!-- Main crescent shape - straighter and longer -->
      <path d="M 25 5 A 5 10 0 0 1 25 50 A 7 12 0 0 0 25 5 Z" 
            fill="url(#hilalGradient)" 
            stroke="rgba(168, 85, 247, 1)" 
            stroke-width="2"
            filter="url(#glowEffect)">
        <animate attributeName="stroke-opacity" values="0.8;1;0.8" dur="1s" repeatCount="indefinite"/>
      </path>
      
      <!-- Energy particles -->
      <circle cx="20" cy="12" r="1.5" fill="rgba(168, 85, 247, 0.8)">
        <animate attributeName="cy" values="12;42;12" dur="2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0.3;0.8" dur="2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="23" cy="20" r="1" fill="rgba(168, 85, 247, 0.6)">
        <animate attributeName="cy" values="20;35;20" dur="1.8s" repeatCount="indefinite" begin="0.3s"/>
        <animate attributeName="opacity" values="0.6;0.2;0.6" dur="1.8s" repeatCount="indefinite" begin="0.3s"/>
      </circle>
      <circle cx="21" cy="32" r="1.2" fill="rgba(168, 85, 247, 0.7)">
        <animate attributeName="cy" values="32;15;32" dur="2.2s" repeatCount="indefinite" begin="0.6s"/>
        <animate attributeName="opacity" values="0.7;0.2;0.7" dur="2.2s" repeatCount="indefinite" begin="0.6s"/>
      </circle>
    </svg>
  `;
  
  document.body.appendChild(hilal);
  
  // Update position with plane
  function updateHilalPosition() {
    if (!document.body.contains(hilal) || !isGameMode) return;
    
    const planeRect = airplane.getBoundingClientRect();
    const planeCX = (planeRect.left + planeRect.right) / 2;
    const planeCY = (planeRect.top + planeRect.bottom) / 2;
    
    // Position closer to plane (28px)
    const angleRad = directAngle * Math.PI / 180;
    const frontX = planeCX + 28 * Math.cos(angleRad);
    const frontY = planeCY + 28 * Math.sin(angleRad);
    
    hilal.style.left = frontX + 'px';
    hilal.style.top = frontY + 'px';
    hilal.style.transform = `translate(-50%, -50%) rotate(${directAngle}deg)`;
    
    requestAnimationFrame(updateHilalPosition);
  }
  
  requestAnimationFrame(updateHilalPosition);
}

function updatePowerLevelUI() {
  const fireText = document.getElementById('fire-level-text');
  const flareText = document.getElementById('flare-level-text');
  const shieldText = document.getElementById('shield-level-text');
  
  if (fireText) {
    fireText.textContent = fireUpgradeLevel === MAX_FIRE_LEVEL ? 'MAX' : `Lv${fireUpgradeLevel}`;
  }
  if (flareText) {
    flareText.textContent = flareUpgradeLevel === MAX_FLARE_LEVEL ? 'MAX' : `Lv${flareUpgradeLevel}`;
  }
  if (shieldText) {
    shieldText.textContent = shieldUpgradeLevel === MAX_SHIELD_LEVEL ? 'ON' : 'OFF';
  }
}

function resetUpgrades() {
  fireUpgradeLevel = 0;
  flareUpgradeLevel = 0;
  shieldUpgradeLevel = 0;
  
  if (autoFireInterval) {
    clearInterval(autoFireInterval);
    autoFireInterval = null;
  }
  
  if (flareAutoDropInterval) {
    clearInterval(flareAutoDropInterval);
    flareAutoDropInterval = null;
  }
  
  const hilal = document.getElementById('hilal-shield');
  if (hilal) hilal.remove();
  
  // Remove all player bullets
  document.querySelectorAll('.player-bullet').forEach(b => b.remove());
  
  updatePowerLevelUI();
}

// Check hilal shield collision with enemy fire particles
function checkHilalShieldCollision() {
  if (shieldUpgradeLevel === 0) return;
  
  const hilal = document.getElementById('hilal-shield');
  if (!hilal) return;
  
  const hilalRect = hilal.getBoundingClientRect();
  const hilalCX = (hilalRect.left + hilalRect.right) / 2;
  const hilalCY = (hilalRect.top + hilalRect.bottom) / 2;
  
  const fireParticles = [...document.querySelectorAll('.enemy-fire-particle')];
  
  fireParticles.forEach(particle => {
    if (!document.body.contains(particle)) return;
    
    const pRect = particle.getBoundingClientRect();
    const pCX = (pRect.left + pRect.right) / 2;
    const pCY = (pRect.top + pRect.bottom) / 2;
    
    const dist = Math.hypot(hilalCX - pCX, hilalCY - pCY);
    
    if (dist < 25) {
      // Block the particle with purple explosion!
      triggerExplosion(pCX, pCY, "purple");
      particle.remove();
    }
  });
}

// Auto-fire system
function startAutoFire() {
  if (autoFireInterval) {
    clearInterval(autoFireInterval);
  }
  
  if (fireUpgradeLevel === 0) return;
  
  // Fire rate varies by level
  let fireRate;
  if (fireUpgradeLevel === 1) {
    fireRate = 1400; // Level 1: Slower
  } else if (fireUpgradeLevel === 2) {
    fireRate = 1800; // Level 2: Even slower (2 bullets)
  } else {
    fireRate = 2000; // Level 3: Slowest (3 tracking bullets)
  }
  
  autoFireInterval = setInterval(() => {
    if (!isGameMode || planeDestroyed || fireUpgradeLevel === 0) return;
    
    const planeRect = airplane.getBoundingClientRect();
    const planeCX = (planeRect.left + planeRect.right) / 2;
    const planeCY = (planeRect.top + planeRect.bottom) / 2;
    
    const angleRad = directAngle * Math.PI / 180;
    
    if (fireUpgradeLevel === 1) {
      // Level 1: Single bullet
      createPlayerBullet(planeCX, planeCY, angleRad, false);
    } else if (fireUpgradeLevel === 2) {
      // Level 2: Two bullets (spread)
      const spreadAngle = 0.15;
      createPlayerBullet(planeCX, planeCY, angleRad - spreadAngle, false);
      createPlayerBullet(planeCX, planeCY, angleRad + spreadAngle, false);
    } else if (fireUpgradeLevel === 3) {
      // Level 3: Three bullets with gentle tracking (spread)
      const spreadAngle = 0.2;
      createPlayerBullet(planeCX, planeCY, angleRad - spreadAngle, true);
      createPlayerBullet(planeCX, planeCY, angleRad, true);
      createPlayerBullet(planeCX, planeCY, angleRad + spreadAngle, true);
    }
  }, fireRate);
}

function createPlayerBullet(startX, startY, initialAngle, isTracking) {
  // If PixiJS is active, use PixiJS bullets
  if (typeof isPixiActive !== 'undefined' && isPixiActive() && typeof createPixiPlayerBullet !== 'undefined') {
    return createPixiPlayerBullet(startX, startY, initialAngle * 180 / Math.PI, isTracking);
  }
  
  // Otherwise, use DOM-based bullets
  const bullet = document.createElement('div');
  bullet.classList.add('player-bullet');
  bullet.style.position = 'fixed';
  bullet.style.width = '6px';
  bullet.style.height = '6px';
  bullet.style.borderRadius = '50%';
  bullet.style.background = 'radial-gradient(circle, #fff, #a855f7)';
  bullet.style.boxShadow = '0 0 8px rgba(168, 85, 247, 0.8)';
  bullet.style.left = startX + 'px';
  bullet.style.top = startY + 'px';
  bullet.style.zIndex = '5500';
  bullet.style.pointerEvents = 'none';
  document.body.appendChild(bullet);
  
  const speed = 8;
  let currentAngle = initialAngle;
  
  function animate() {
    if (!document.body.contains(bullet)) return;
    
    let x = parseFloat(bullet.style.left);
    let y = parseFloat(bullet.style.top);
    
    // Check if off-screen
    if (x < -50 || x > window.innerWidth + 50 || y < -50 || y > window.innerHeight + 50) {
      bullet.remove();
      return;
    }
    
    // Gentle tracking logic (only adjust towards enemies ahead)
    if (isTracking) {
      const target = findNearestEnemyAhead(x, y, currentAngle);
      if (target) {
        const targetAngle = Math.atan2(target.y - y, target.x - x);
        const angleDiff = targetAngle - currentAngle;
        
        // Normalize angle difference to -PI to PI
        let normalizedDiff = angleDiff;
        while (normalizedDiff > Math.PI) normalizedDiff -= 2 * Math.PI;
        while (normalizedDiff < -Math.PI) normalizedDiff += 2 * Math.PI;
        
        // Very gentle turn rate (0.02 radians per frame ~= 1.15 degrees)
        const turnRate = 0.02;
        if (Math.abs(normalizedDiff) > turnRate) {
          currentAngle += Math.sign(normalizedDiff) * turnRate;
        }
      }
    }
    
    const vx = Math.cos(currentAngle) * speed;
    const vy = Math.sin(currentAngle) * speed;
    
    bullet.style.left = (x + vx) + 'px';
    bullet.style.top = (y + vy) + 'px';
    
    // Check collision with enemies
    checkPlayerBulletCollision(bullet);
    
    requestAnimationFrame(animate);
  }
  
  requestAnimationFrame(animate);
}

function findNearestEnemyAhead(bulletX, bulletY, bulletAngle) {
  const meteors = [...document.querySelectorAll('.meteor:not([data-type])')];
  const planes = [...document.querySelectorAll('img[data-type="plane"]')];
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  
  const allEnemies = [...meteors, ...planes, ...missiles];
  
  let nearest = null;
  let minDist = Infinity;
  
  allEnemies.forEach(enemy => {
    if (!document.body.contains(enemy)) return;
    const rect = enemy.getBoundingClientRect();
    const ex = (rect.left + rect.right) / 2;
    const ey = (rect.top + rect.bottom) / 2;
    
    // Calculate angle from bullet to enemy
    const angleToEnemy = Math.atan2(ey - bulletY, ex - bulletX);
    let angleDiff = angleToEnemy - bulletAngle;
    
    // Normalize angle difference
    while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
    while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
    
    // Only consider enemies within a 60-degree cone ahead (±30 degrees = ±0.52 radians)
    if (Math.abs(angleDiff) > 0.52) return;
    
    const dist = Math.hypot(ex - bulletX, ey - bulletY);
    
    if (dist < minDist && dist < 300 && dist > 50) { // 50-300px range
      minDist = dist;
      nearest = { x: ex, y: ey };
    }
  });
  
  return nearest;
}

function checkPlayerBulletCollision(bullet) {
  if (!document.body.contains(bullet)) return;
  
  const bRect = bullet.getBoundingClientRect();
  const bCX = (bRect.left + bRect.right) / 2;
  const bCY = (bRect.top + bRect.bottom) / 2;
  
  // Check meteors
  const meteors = [...document.querySelectorAll('.meteor:not([data-type])')];
  for (const meteor of meteors) {
    if (!document.body.contains(meteor)) continue;
    const mRect = meteor.getBoundingClientRect();
    const mCX = (mRect.left + mRect.right) / 2;
    const mCY = (mRect.top + mRect.bottom) / 2;
    
    if (Math.hypot(bCX - mCX, bCY - mCY) < 30) {
      triggerExplosion(mCX, mCY, "#888");
      meteor.remove();
      bullet.remove();
      if (typeof addScore !== 'undefined') addScore(10);
      return;
    }
  }
  
  // Check enemy planes
  const planes = [...document.querySelectorAll('img[data-type="plane"]')];
  for (const plane of planes) {
    if (!document.body.contains(plane)) continue;
    const pRect = plane.getBoundingClientRect();
    const pCX = (pRect.left + pRect.right) / 2;
    const pCY = (pRect.top + pRect.bottom) / 2;
    
    if (Math.hypot(bCX - pCX, bCY - pCY) < 35) {
      triggerExplosion(pCX, pCY, "red");
      plane.remove();
      currentPlanes--;
      bullet.remove();
      if (typeof addScore !== 'undefined') addScore(50);
      return;
    }
  }
  
  // Check missiles
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  for (const missile of missiles) {
    if (!document.body.contains(missile)) continue;
    const mRect = missile.getBoundingClientRect();
    const mCX = (mRect.left + mRect.right) / 2;
    const mCY = (mRect.top + mRect.bottom) / 2;
    
    if (Math.hypot(bCX - mCX, bCY - mCY) < 25) {
      triggerExplosion(mCX, mCY, "orange");
      missile.remove();
      currentMissiles--;
      bullet.remove();
      if (typeof addScore !== 'undefined') addScore(30);
      return;
    }
  }
}
