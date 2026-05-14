let planeHasShield = false;
const planeShieldElem = document.getElementById('plane-shield');

let isGameMode = false;
let score = 0;
let isGameLive = false;

let gameTime = 0;
let gameTimeInterval = null;
const timerDisplay = document.getElementById('timer-display');

const gameOverlay = document.getElementById('game-overlay');
const finalScoreElem = document.getElementById('final-score');
const finalTimeElem = document.getElementById('final-time');
const scoreDisplay = document.getElementById('score-display');
const scoreValueElem = document.getElementById('score-value');

let heartCount = 0;
const heartContainer = document.getElementById('heart-container');
const maxHeartLabel = document.getElementById('max-heart-label');

let shieldTimeLeft = 0;
let shieldTimerId = null;
const shieldTimerWrapper = document.getElementById('shield-timer-wrapper');
const shieldTimerLabel = document.getElementById('shield-timer-label');

let currentLevel = 1;
const levelLabel = document.getElementById('level-label');
levelLabel.style.display = 'none';

function startGameTimers() {
  gameTime = 0;
  score = 0;
  timerDisplay.textContent = '00:00';
  scoreValueElem.textContent = '0';
  timerDisplay.style.display = 'block'
  levelLabel.style.display = 'block';
  uiPanel.classList.remove('hidden');
  if (gameTimeInterval) clearInterval(gameTimeInterval);

  gameTimeInterval = setInterval(() => {
    if (isGameMode && !planeDestroyed) {
      timerDisplay.textContent = formatTime(gameTime);
      scoreValueElem.textContent = score.toString();
    }
  }, 1000);
}

function stopGameTimers() {
  if (gameTimeInterval) {
    clearInterval(gameTimeInterval);
    gameTimeInterval = null;
  }
  timerDisplay.style.display = "none";
}
function formatTime(sec) {
  let m = Math.floor(sec / 60);
  let s = sec % 60;
  let mm = (m < 10) ? ("0" + m) : ("" + m);
  let ss = (s < 10) ? ("0" + s) : ("" + s);
  return mm + ":" + ss;
}

function setShieldActive(isActive) {
  const shieldDiv = document.getElementById('shield-div');
  const shieldPlaceholder = document.getElementById('shield-placeholder-container');

  if (isActive) {
    shieldDiv.classList.remove('hidden');
    shieldPlaceholder.style.display = 'none';
  } else {
    shieldDiv.classList.add('hidden');
    shieldPlaceholder.style.display = 'flex';
  }
}

function respawnPlayerPlane(skipAlert = false) {
  if (skipAlert) {
    // Direct respawn without alert (for game restart/exit)
    planeDestroyed = false;
    airplane.style.visibility = "visible";
    airplane.classList.remove("blinking");
  } else {
    // IMPORTANT: Keep planeDestroyed = true during countdown to prevent collisions
    // It's already set to true from the collision that triggered this respawn
    
    // Keep plane invisible during countdown
    airplane.style.visibility = "hidden";
    
    // Show respawn alert (during gameplay)
    showRespawnAlert(() => {
      // Callback executes AFTER countdown finishes - NOW safe to respawn
      planeDestroyed = false; // Enable collisions again
      airplane.style.visibility = "visible";
      airplane.classList.add("blinking");
      
      // Show player location indicator
      showPlayerIndicator();
      
      setTimeout(() => {
        airplane.classList.remove("blinking");
      }, 3000);
    });
  }
}

function showPlayerIndicator() {
  const indicator = document.getElementById('player-indicator');
  if (!indicator) return;
  
  indicator.classList.remove('hidden');
  
  // Update indicator position to follow player
  let startTime = Date.now();
  const duration = 2000; // 2 seconds
  
  function updateIndicatorPosition() {
    const elapsed = Date.now() - startTime;
    
    if (elapsed >= duration) {
      indicator.classList.add('hidden');
      return;
    }
    
    const planeRect = airplane.getBoundingClientRect();
    const planeCenterX = (planeRect.left + planeRect.right) / 2;
    const planeTop = planeRect.top;
    
    // Position indicator above the player (80px above)
    indicator.style.left = `${planeCenterX}px`;
    indicator.style.top = `${planeTop - 80}px`;
    indicator.style.transform = 'translateX(-50%)';
    
    requestAnimationFrame(updateIndicatorPosition);
  }
  
  updateIndicatorPosition();
}

function showRespawnAlert(callback) {
  const respawnAlert = document.getElementById('respawn-alert');
  const respawnTimer = document.getElementById('respawn-timer');
  
  respawnAlert.classList.remove('hidden');
  respawnAlert.classList.add('animate-scale-in');
  
  let countdown = 3;
  respawnTimer.textContent = countdown;
  
  const interval = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      respawnTimer.textContent = countdown;
      // Pulse animation
      respawnTimer.classList.remove('animate-countdown');
      void respawnTimer.offsetWidth;
      respawnTimer.classList.add('animate-countdown');
    } else {
      clearInterval(interval);
      respawnAlert.classList.add('hidden');
      respawnAlert.classList.remove('animate-scale-in');
      if (callback) callback();
    }
  }, 1000); // Changed from 500ms to 1000ms for slower countdown
}

function triggerExplosion(x, y, color = null) {
  const explosion = document.createElement('div');
  explosion.classList.add('explosion');
  explosion.style.left = x + 'px';
  explosion.style.top = y + 'px';
  if (color) {
    explosion.style.background = `radial-gradient(circle, ${color} 20%, rgba(0,0,0,0)80%)`;
  }
  document.body.appendChild(explosion);
  setTimeout(() => explosion.remove(), 1000);
}

function startShieldTimer() {
  shieldTimeLeft = 10;
  shieldTimerLabel.textContent = shieldTimeLeft.toString();
  // Remove inline color styles - let CSS handle it
  shieldTimerLabel.style.color = '';

  // Apply shield to wingmen too
  applyShieldToWingmen();

  if (shieldTimerId) clearInterval(shieldTimerId);
  shieldTimerId = setInterval(() => {
    shieldTimeLeft--;
    shieldTimerLabel.textContent = shieldTimeLeft.toString();
    
    // Change color for last 3 seconds
    if (shieldTimeLeft <= 3) {
      shieldTimerLabel.style.color = '#ef4444'; // Red color
    } else {
      shieldTimerLabel.style.color = ''; // Use default white from CSS
    }
    
    if (shieldTimeLeft <= 0) {
      clearInterval(shieldTimerId);
      planeHasShield = false;
      setShieldActive(false);
      planeShieldElem.style.display = 'none';
      removeShieldFromWingmen();
    }
  }, 1000);
}
function stopShieldTimer() {
  if (shieldTimerId) clearInterval(shieldTimerId);
}

function updateHeartDisplay() {
  const hearts = heartContainer.querySelectorAll('img');
  hearts.forEach((img, index) => {
    if (index < heartCount) {
      img.src = 'assets/images/mini_game/final/heart.png';
      img.classList.remove('opacity-50');
    } else {
      img.src = 'assets/images/mini_game/placeholder/heart.png';
      img.classList.add('opacity-50');
    }
  });
  heartContainer.style.display = 'flex';
}

function updateLevelLabel() {
  let labelText = currentLevel.toString();
  if (currentLevel >= 5) labelText = '5 MAX';
  levelLabel.textContent = labelText;
  
  // Colors are handled by CSS now
}

function showLevelUpAnimation() {
  // Big centered text
  const bigText = document.createElement('div');
  bigText.style.position = 'fixed';
  bigText.style.left = '50%';
  bigText.style.top = '50%';
  bigText.style.transform = 'translate(-50%, -50%) scale(0)';
  bigText.style.fontSize = '120px';
  bigText.style.fontWeight = 'black';
  bigText.style.background = 'linear-gradient(135deg, #a855f7, #ec4899, #3b82f6)';
  bigText.style.webkitBackgroundClip = 'text';
  bigText.style.backgroundClip = 'text';
  bigText.style.webkitTextFillColor = 'transparent';
  bigText.style.textShadow = '0 0 30px rgba(168, 85, 247, 0.8)';
  bigText.style.zIndex = '14000';
  bigText.style.pointerEvents = 'none';
  bigText.textContent = `LEVEL ${currentLevel}`;
  document.body.appendChild(bigText);
  
  // Animate in
  setTimeout(() => {
    bigText.style.transition = 'all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)';
    bigText.style.transform = 'translate(-50%, -50%) scale(1)';
  }, 50);
  
  // Animate out
  setTimeout(() => {
    bigText.style.transition = 'all 0.4s ease-out';
    bigText.style.transform = 'translate(-50%, -150%) scale(0.5)';
    bigText.style.opacity = '0';
  }, 1500);
  
  setTimeout(() => bigText.remove(), 1900);
  
  // Screen flash border effect
  if (currentLevel >= 5) {
    // Red flash for max level
    createScreenFlash('#ff0000', '#ff00ff');
  } else if (currentLevel >= 3) {
    // Purple flash for high levels
    createScreenFlash('#a855f7', '#ec4899');
  } else {
    // Blue flash for early levels
    createScreenFlash('#3b82f6', '#8b5cf6');
  }
}

function createScreenFlash(color1, color2) {
  const flash = document.createElement('div');
  flash.style.position = 'fixed';
  flash.style.top = '0';
  flash.style.left = '0';
  flash.style.width = '100vw';
  flash.style.height = '100vh';
  flash.style.pointerEvents = 'none';
  flash.style.zIndex = '13500';
  flash.style.opacity = '0';
  flash.style.boxShadow = `inset 0 0 100px 20px ${color1}, inset 0 0 200px 40px ${color2}`;
  document.body.appendChild(flash);
  
  // Flash animation
  setTimeout(() => {
    flash.style.transition = 'opacity 0.2s';
    flash.style.opacity = '1';
  }, 50);
  
  setTimeout(() => {
    flash.style.transition = 'opacity 0.5s';
    flash.style.opacity = '0';
  }, 250);
  
  setTimeout(() => flash.remove(), 750);
}

function doLevelUpReward() {
  // Big level up animation
  showLevelUpAnimation();
  
  let given = '';

  if (heartCount < 3) {
    heartCount++;
    updateHeartDisplay();
    given = '+1 Life ❤️';
  } else {
    if (purpleOrbCount < 3) {
      purpleOrbCount++;
      updatePurpleOrbs();
      given = '+1 Purple Orb 💜';
    } else {
      if (flareCount < 3) {
        flareCount++;
        updateFlareUI();
        given = '+1 Flare ✨';
      } else {
        if (!planeHasShield) {
          planeHasShield = true;
          setShieldActive(true);
          planeShieldElem.style.display = 'block';
          startShieldTimer();
          given = 'Shield Activated 🛡️';
        } else {
          given = 'All Maxed! 🎉';
        }
      }
    }
  }
  
  // Show reward below top UI bar
  showRewardMessage(given);
}

function showRewardMessage(text) {
  const reward = document.createElement('div');
  reward.style.position = 'fixed';
  reward.style.left = '50%';
  reward.style.top = '80px'; // Below UI bar
  reward.style.transform = 'translate(-50%, -50px)';
  reward.style.fontSize = '28px';
  reward.style.fontWeight = 'bold';
  reward.style.color = '#fff';
  reward.style.background = 'linear-gradient(135deg, rgba(168, 85, 247, 0.9), rgba(236, 72, 153, 0.9))';
  reward.style.padding = '12px 24px';
  reward.style.borderRadius = '12px';
  reward.style.border = '2px solid rgba(255, 255, 255, 0.3)';
  reward.style.boxShadow = '0 4px 20px rgba(168, 85, 247, 0.5)';
  reward.style.zIndex = '13000';
  reward.style.pointerEvents = 'none';
  reward.style.opacity = '0';
  reward.textContent = text;
  document.body.appendChild(reward);
  
  // Animate in
  setTimeout(() => {
    reward.style.transition = 'all 0.4s ease-out';
    reward.style.transform = 'translate(-50%, 0)';
    reward.style.opacity = '1';
  }, 100);
  
  // Animate out
  setTimeout(() => {
    reward.style.transition = 'all 0.5s ease-out';
    reward.style.transform = 'translate(-50%, -80px)';
    reward.style.opacity = '0';
  }, 2000);
  
  setTimeout(() => reward.remove(), 2500);
}

function checkLevelUp() {
  let oldLevel = currentLevel;

  if (score >= 1000 && currentLevel < 5) {
    currentLevel = 5;
  } else if (score >= 750 && currentLevel < 4) {
    currentLevel = 4;
  } else if (score >= 500 && currentLevel < 3) {
    currentLevel = 3;
  } else if (score >= 250 && currentLevel < 2) {
    currentLevel = 2;
  }

  if (currentLevel > oldLevel) {
    updateLevelLabel();
    doLevelUpReward();
    
    // Start wingman system when reaching Level 3
    if (currentLevel === 3 && oldLevel < 3) {
      initWingmanSystem();
      updateWingmanUI();
    }
  }
}

// Cache for getBoundingClientRect (reduce DOM reads)
let rectCache = new Map();
let cacheFrame = 0;

function getCachedRect(element) {
  const key = element;
  const cache = rectCache.get(key);
  
  if (cache && cache.frame === cacheFrame) {
    return cache.rect;
  }
  
  const rect = element.getBoundingClientRect();
  rectCache.set(key, { rect, frame: cacheFrame });
  return rect;
}

// Periodic cache cleanup to prevent memory leaks
setInterval(() => {
  if (rectCache.size > 50) {
    rectCache.clear();
  }
}, 5000);

function checkMissileMissileCollisions() {
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  
  // Skip if too few missiles
  if (missiles.length < 2) return;
  
  for (let i = 0; i < missiles.length; i++) {
    if (!document.body.contains(missiles[i])) continue;
    
    for (let j = i + 1; j < missiles.length; j++) {
      if (!document.body.contains(missiles[j])) continue;
      
      const r1 = getCachedRect(missiles[i]);
      const r2 = getCachedRect(missiles[j]);
      
      if (rectsIntersect(r1, r2)) {
        triggerExplosion((r1.left + r1.right) / 2, (r1.top + r1.bottom) / 2, "darkred");
        missiles[i].remove();
        missiles[j].remove();
        if (currentMissiles > 0) currentMissiles = Math.max(0, currentMissiles - 2);
        break; // Exit inner loop since missiles[i] is removed
      }
    }
  }
}

function checkMeteorPlaneCollisions() {
  const meteors = [...document.querySelectorAll('.meteor')];
  
  // Skip if no meteors
  if (meteors.length === 0) return;
  
  const airplaneRect = getCachedRect(airplane);

  meteors.forEach(m => {
    if (!document.body.contains(m)) return;
    
    const dt = m.getAttribute('data-type');
    const isEnemyPlane = (dt === 'plane');
    const isMeteor = (!dt);
    const isHeart = (dt === 'heart');

    if (isGameMode && !planeDestroyed) {
      const r = getCachedRect(m);
      if (rectsIntersect(airplaneRect, r)) {
        if (isHeart) {
          m.remove();
          if (heartCount < 3) {
            heartCount++;
            updateHeartDisplay();
          }
        }
        else if (isEnemyPlane || isMeteor) {
          if (planeHasShield) {
            let color = isEnemyPlane ? "darkorange" : "darkgray";
            triggerExplosion((r.left + r.right) / 2, (r.top + r.bottom) / 2, color);
            m.remove();
            planeHasShield = false;
            setShieldActive(false);
            planeShieldElem.style.display = 'none';
            stopShieldTimer();
          } else {
            triggerExplosion(
              (airplaneRect.left + airplaneRect.right) / 2,
              (airplaneRect.top + airplaneRect.bottom) / 2,
              "purple"
            );
            planeDestroyed = true;
            airplane.style.visibility = 'hidden';

            let color2 = isEnemyPlane ? "darkorange" : "darkgray";
            triggerExplosion((r.left + r.right) / 2, (r.top + r.bottom) / 2, color2);
            m.remove();

            if (heartCount > 0) {
              heartCount--;
              updateHeartDisplay();
              destroyAllWingmen(); // Wingmen explode when player dies
              setTimeout(() => respawnPlayerPlane(), 500);
            } else {
              destroyAllWingmen(); // Wingmen explode on game over
              endGame();
            }
          }
        }
      }
    }
  });
}

function checkMissileEnemyPlaneCollisions() {
  if (!isGameMode && currentLevel >= 4) return;
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  const enemyPlanes = [...document.querySelectorAll('img[data-type="plane"]')];

  // Skip if no entities
  if (missiles.length === 0 || enemyPlanes.length === 0) return;

  missiles.forEach(m => {
    if (!document.body.contains(m)) return;
    
    const mr = getCachedRect(m);
    enemyPlanes.forEach(ePlane => {
      if (!document.body.contains(ePlane)) return;
      if (ePlane.dataset.noMissileCollision === "true") return;
      
      const er = getCachedRect(ePlane);
      if (rectsIntersect(mr, er)) {
        triggerExplosion((mr.left + mr.right) / 2, (mr.top + mr.bottom) / 2, "darkred");
        m.remove();
        triggerExplosion((er.left + er.right) / 2, (er.top + er.bottom) / 2, "darkorange");
        ePlane.remove();

        score += 5;
        scoreValueElem.textContent = score.toString();
        if (currentMissiles > 0) currentMissiles--;
      }
    });
  });
}

function checkCollisions() {
  // Skip DOM collision detection if PixiJS is active
  if (typeof isPixiActive !== 'undefined' && isPixiActive()) {
    return; // PixiJS handles its own collisions
  }
  
  // Increment cache frame for this tick
  cacheFrame++;
  
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  const powers = [
    ...document.querySelectorAll('img[data-type="powerup"],img[data-type="flare"],img[data-type="heart"]'),
    ...document.querySelectorAll('div[data-type="upgrade"]')
  ];

  const airplaneRect = getCachedRect(airplane);
  const shieldRadius = 40;
  const airplaneCenterX = (airplaneRect.left + airplaneRect.right) / 2;
  const airplaneCenterY = (airplaneRect.top + airplaneRect.bottom) / 2;

  // Don't collect powerups during respawn or when invulnerable
  const isInvulnerable = airplane.classList.contains('blinking');

  if (typeof planeDestroyed !== 'undefined' && !planeDestroyed && !isInvulnerable) {
    powers.forEach(p => {
      if (!document.body.contains(p)) return;

      let dt = p.getAttribute('data-type');
      const r = getCachedRect(p);
      if (rectsIntersect(airplaneRect, r)) {
        if (dt === "powerup") {
          p.remove();
          planeHasShield = true;
          planeShieldElem.style.display = 'block';
          setShieldActive(true);
          startShieldTimer();
        } else if (dt === "flare") {
          p.remove();
          if (flareCount < 3) {
            flareCount++;
            updateFlareUI();
          }
        } else if (dt === "upgrade") {
          p.remove();
          processUpgrade();
        } else if (dt === "heart") {
          p.remove();
          if (heartCount < 3) {
            heartCount++;
            updateHeartDisplay();
          }
        }
      }
    });
  }

  // missiles for purple plane
  missiles.forEach(m => {
    if (!document.body.contains(m)) return;
    
    const mr = getCachedRect(m);
    let cx = (mr.left + mr.right) / 2, cy = (mr.top + mr.bottom) / 2;
    
    // Skip collision if plane is blinking (invulnerable)
    const isInvulnerable = airplane.classList.contains('blinking');
    
    if (!planeDestroyed && !isInvulnerable) {
      if (planeHasShield) {
        let dx = airplaneCenterX - cx;
        let dy = airplaneCenterY - cy;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < shieldRadius) {
          triggerExplosion(cx, cy, "darkred");
          m.remove();
          planeHasShield = false;
          setShieldActive(false);
          planeShieldElem.style.display = 'none';
          stopShieldTimer();
          if (currentMissiles > 0) currentMissiles--;
        }
      } else {
        if (rectsIntersect(airplaneRect, mr)) {
          triggerExplosion(airplaneCenterX, airplaneCenterY, "purple");
          m.remove();
          if (currentMissiles > 0) currentMissiles--;
          planeDestroyed = true;
          airplane.style.visibility = 'hidden';

          if (heartCount > 0) {
            heartCount--;
            updateHeartDisplay();
            destroyAllWingmen(); // Wingmen explode when player dies
            setTimeout(() => respawnPlayerPlane(), 500);
          } else {
            destroyAllWingmen(); // Wingmen explode on game over
            endGame();
          }
        }
      }
    }
  });
  checkMissileMissileCollisions();
  checkMeteorPlaneCollisions();
  checkMissileEnemyPlaneCollisions();
  checkEnemyPlaneLogic();
  checkWingmanCollisions();
  if (typeof checkHilalShieldCollision !== 'undefined') {
    checkHilalShieldCollision();
  }
  requestAnimationFrame(checkCollisions);
}

function checkEnemyPlaneLogic() {
  if (!isGameMode) return;
  const enemyPlanes = [...document.querySelectorAll('img[data-type="plane"]')];

  enemyPlanes.forEach(plane => {
    if (!document.body.contains(plane)) return;
    
    // Level 2+: Fire particles (varied firing patterns)
    if (currentLevel >= 2 && !plane.dataset.particleInterval) {
      // Randomize plane's firing behavior
      const firingType = Math.random();
      let fireRate, burstSize, fireChance;
      
      if (firingType < 0.3) {
        // Rapid fire (30% of planes)
        fireRate = 800;
        burstSize = 3; // Fire 3 shots in burst
        fireChance = 0.6;
        plane.dataset.firingType = 'rapid';
      } else if (firingType < 0.6) {
        // Normal fire (30% of planes)
        fireRate = 1500;
        burstSize = 1;
        fireChance = 0.5;
        plane.dataset.firingType = 'normal';
      } else {
        // Slow heavy fire (40% of planes)
        fireRate = 2500;
        burstSize = 1;
        fireChance = 0.7;
        plane.dataset.firingType = 'slow';
      }
      
      plane.dataset.particleInterval = setInterval(() => {
        if (!document.body.contains(plane)) {
          clearInterval(plane.dataset.particleInterval);
          return;
        }
        
        if (Math.random() < fireChance) {
          const r = plane.getBoundingClientRect();
          let transform = plane.style.transform;
          let match = transform.match(/rotate\(([-0-9.]+)deg\)/);
          let planeAngle = match ? parseFloat(match[1]) : 0;
          let planeAngleRad = planeAngle * Math.PI / 180;
          
          let noseX = (r.left + r.right) / 2 + 40 * Math.cos(planeAngleRad);
          let noseY = (r.top + r.bottom) / 2 + 40 * Math.sin(planeAngleRad);
          
          // Fire burst
          for (let i = 0; i < burstSize; i++) {
            setTimeout(() => {
              if (document.body.contains(plane)) {
                const r2 = plane.getBoundingClientRect();
                let transform2 = plane.style.transform;
                let match2 = transform2.match(/rotate\(([-0-9.]+)deg\)/);
                let angle2 = match2 ? parseFloat(match2[1]) : 0;
                let angleRad2 = angle2 * Math.PI / 180;
                let x = (r2.left + r2.right) / 2 + 40 * Math.cos(angleRad2);
                let y = (r2.top + r2.bottom) / 2 + 40 * Math.sin(angleRad2);
                createEnemyFireParticle(x, y, angleRad2);
              }
            }, i * 150); // 150ms delay between burst shots
          }
        }
      }, fireRate);
    }
    
    // Level 3+: Rocket firing (original system)
    if (currentLevel >= 3) {
      if (!plane.dataset.rocketInterval) {
        plane.dataset.rocketInterval = setInterval(() => {
          if (!document.body.contains(plane)) {
            clearInterval(plane.dataset.rocketInterval);
            return;
          }
          if (Math.random() < 0.3) {
            blinkRedCircle(plane, () => {
              plane.dataset.noMissileCollision = "true";
              setTimeout(() => {
                delete plane.dataset.noMissileCollision;
              }, 2000);

              const r = plane.getBoundingClientRect();
              let transform = plane.style.transform;
              let match = transform.match(/rotate\(([-0-9.]+)deg\)/);
              let planeAngle = match ? parseFloat(match[1]) : 0;
              let planeAngleRad = planeAngle * Math.PI / 180;

              let noseX = (r.left + r.right) / 2 + 50 * Math.cos(planeAngleRad);
              let noseY = (r.top + r.bottom) / 2 + 50 * Math.sin(planeAngleRad);
              createMissileFrom(noseX, noseY);
            });
          }
        }, 2000);
      }
    }

    if (currentLevel >= 4) {
      if (!plane.dataset.partialFollow) {
        plane.dataset.partialFollow = "true";
        plane.style.transition = "none";
        plane.followAngle = null;

        function partialFollow() {
          if (!document.body.contains(plane)) return;
          const planeRect = plane.getBoundingClientRect();
          let px = (planeRect.left + planeRect.right) / 2;
          let py = (planeRect.top + planeRect.bottom) / 2;

          const myRect = airplane.getBoundingClientRect();
          let mx = (myRect.left + myRect.right) / 2;
          let my = (myRect.top + myRect.bottom) / 2;

          let dx = mx - px, dy = my - py;
          let distance = Math.hypot(dx, dy);
          const desiredDist = 200;
          // let speed = (currentLevel >= 4) ? 2.5 : 1.5;
          let speed = 1.5
          let newAngle = Math.atan2(dy, dx);

          if (distance > desiredDist) {
            if (plane.followAngle === null) {
              plane.followAngle = newAngle;
            } else {
              plane.followAngle = lerpAngle(plane.followAngle, newAngle, 0.1);
            }
          }
          let angle = (plane.followAngle !== null) ? plane.followAngle : newAngle;

          px += speed * Math.cos(angle);
          py += speed * Math.sin(angle);
          plane.style.left = px + "px";
          plane.style.top = py + "px";

          let deg = angle * (180 / Math.PI);
          // GPU accelerated transform
          plane.style.transform = `translate3d(-50%,-50%,0) rotate(${deg}deg)`;
          plane.style.willChange = 'transform';
          requestAnimationFrame(partialFollow);
        }
        requestAnimationFrame(partialFollow);
      }
    }
  });
}

// Enemy fire particle system (Level 2+)
function createEnemyFireParticle(startX, startY, angleRad) {
  const particle = document.createElement('div');
  particle.classList.add('enemy-fire-particle');
  particle.style.position = 'fixed';
  particle.style.width = '8px';
  particle.style.height = '8px';
  particle.style.borderRadius = '50%';
  particle.style.background = 'radial-gradient(circle, #ff4500 0%, #ff6347 50%, #ff0000 100%)';
  particle.style.boxShadow = '0 0 8px #ff4500, 0 0 12px #ff0000';
  particle.style.left = startX + 'px';
  particle.style.top = startY + 'px';
  particle.style.zIndex = '6000';
  particle.style.pointerEvents = 'none';
  document.body.appendChild(particle);
  
  let x = startX;
  let y = startY;
  // Random speed but always faster than enemy planes (1.5)
  // Range: 2.0 to 3.5 (always faster than plane's 1.5 speed)
  const speed = 2.0 + Math.random() * 1.5;
  const lifetime = 3000; // 3 seconds
  const startTime = Date.now();
  
  function animate() {
    if (!document.body.contains(particle)) return;
    
    const elapsed = Date.now() - startTime;
    if (elapsed > lifetime) {
      particle.remove();
      return;
    }
    
    // Move in direction
    x += speed * Math.cos(angleRad);
    y += speed * Math.sin(angleRad);
    
    particle.style.left = x + 'px';
    particle.style.top = y + 'px';
    
    // Fade out over time
    const opacity = 1 - (elapsed / lifetime);
    particle.style.opacity = opacity;
    
    // Check collision with player (only if visible and not invulnerable)
    const isVisible = airplane.style.visibility !== 'hidden';
    const isInvulnerable = airplane.classList.contains('blinking');
    
    if (!planeDestroyed && !isInvulnerable && isVisible) {
      const planeRect = airplane.getBoundingClientRect();
      const planeCX = (planeRect.left + planeRect.right) / 2;
      const planeCY = (planeRect.top + planeRect.bottom) / 2;
      const dist = Math.hypot(x - planeCX, y - planeCY);
      
      if (dist < 30) {
        // Hit player!
        triggerExplosion(planeCX, planeCY, "orange");
        particle.remove();
        planeDestroyed = true;
        airplane.style.visibility = 'hidden';
        
        if (heartCount > 0) {
          heartCount--;
          updateHeartDisplay();
          destroyAllWingmen();
          setTimeout(() => respawnPlayerPlane(), 500);
        } else {
          destroyAllWingmen();
          endGame();
        }
        return;
      }
    }
    
    requestAnimationFrame(animate);
  }
  
  requestAnimationFrame(animate);
}

function blinkRedCircle(plane, callback) {
  const planeRect = plane.getBoundingClientRect();
  const diameter = Math.max(planeRect.width, planeRect.height) + 20;
  const circle = document.createElement('div');
  circle.style.position = 'fixed';
  circle.style.width = diameter + 'px';
  circle.style.height = diameter + 'px';
  circle.style.border = '3px solid red';
  circle.style.borderRadius = '50%';
  circle.style.zIndex = '13000';
  circle.style.opacity = '0';
  document.body.appendChild(circle);

  function updatePosition() {
    if (!document.body.contains(plane)) return;
    const rect = plane.getBoundingClientRect();
    const cx = (rect.left + rect.right) / 2;
    const cy = (rect.top + rect.bottom) / 2;
    circle.style.left = (cx - diameter / 2) + 'px';
    circle.style.top = (cy - diameter / 2) + 'px';
    requestAnimationFrame(updatePosition);
  }
  updatePosition();

  setTimeout(() => {
    circle.style.transition = 'opacity 0.3s';
    circle.style.opacity = '1';
  }, 0);
  setTimeout(() => {
    circle.style.opacity = '0';
  }, 300);
  setTimeout(() => {
    circle.style.opacity = '1';
  }, 600);
  setTimeout(() => {
    circle.style.opacity = '0';
  }, 900);
  setTimeout(() => {
    circle.remove();
    if (callback) callback();
  }, 1000);
}

function createMissileFrom(x, y) {
  const img = document.createElement("img");
  img.src = "assets/images/mini_game/final/missile.png";
  img.setAttribute("data-type", "missile");
  img.style.position = "fixed";
  img.style.pointerEvents = "none";
  img.style.width = "35px";
  img.style.height = "20px";
  img.style.zIndex = "7000";
  img.style.left = x + "px";
  img.style.top = y + "px";
  document.body.appendChild(img);

  let missileX = x, missileY = y;
  let headingAngle = 0;
  let isLockedOn = true;
  const lockDistance = 40;

  function animateMissile() {
    if (!document.body.contains(img)) return;
    
    // Off-screen cleanup for enemy missiles
    const isOffScreen = (x, y) => x < -150 || x > window.innerWidth + 150 || 
                                   y < -150 || y > window.innerHeight + 150;
    if (isOffScreen(missileX, missileY)) {
      img.remove();
      return;
    }
    
    // Check if flare has redirected this missile
    const storedVx = parseFloat(img.getAttribute('data-vx'));
    const storedVy = parseFloat(img.getAttribute('data-vy'));
    const isDistracted = img.getAttribute('data-distracted') === 'true';
    
    if (isDistracted && !isNaN(storedVx) && !isNaN(storedVy)) {
      // Use flare-redirected velocity
      missileX += storedVx;
      missileY += storedVy;
      headingAngle = Math.atan2(storedVy, storedVx);
    } else {
      // Check if player is invulnerable (blinking)
      const isInvulnerable = airplane.classList.contains('blinking');
      
      if (isInvulnerable) {
        // Continue in straight line when player is invulnerable
        let speed = (currentLevel >= 3) ? 2.5 : 2.0;
        missileX += speed * Math.cos(headingAngle);
        missileY += speed * Math.sin(headingAngle);
      } else {
        // Normal tracking behavior
        const planeRect = airplane.getBoundingClientRect();
        const planeCenterX = (planeRect.left + planeRect.right) / 2;
        const planeCenterY = (planeRect.top + planeRect.bottom) / 2;
        let dx = planeCenterX - missileX;
        let dy = planeCenterY - missileY;
        let distance = Math.hypot(dx, dy);

        if (isLockedOn) {
          let desiredAngle = Math.atan2(dy, dx);
          let minTurn = 0.02, maxTurn = 0.2;
          let clampDist = Math.min(distance, 500);
          let turnFactor = minTurn + (maxTurn - minTurn) * (clampDist / 500);
          headingAngle = lerpAngle(headingAngle, desiredAngle, turnFactor);

          // if distance < lockDistance => "dodged"
          if (distance < lockDistance) {
            isLockedOn = false;
            if (isGameMode) {
              score += 10;
              scoreValueElem.textContent = score.toString();
            }
          }
        }
        let speed = (currentLevel >= 3) ? 2.5 : 2.0;
        img.setAttribute('data-speed', speed);
        
        if (distance > speed) {
          missileX += speed * Math.cos(headingAngle);
          missileY += speed * Math.sin(headingAngle);
        } else {
          missileX = planeCenterX;
          missileY = planeCenterY;
        }
      }
    }
    
    img.style.left = missileX + "px";
    img.style.top = missileY + "px";
    let deg = headingAngle * (180 / Math.PI);
    // GPU accelerated transform
    img.style.transform = `translate3d(-50%,-50%,0) rotate(${deg}deg)`;
    img.style.willChange = 'transform';

    requestAnimationFrame(animateMissile);
  }
  requestAnimationFrame(animateMissile);
}

function clearExistingObjects() {
  const allObjs = document.querySelectorAll('.meteor, .missile, .plane, .powerup, .heart, .flare, .flare-particle, .wingman, .wingman-bullet, .enemy-fire-particle');
  allObjs.forEach(o => o.remove());
}

// Wingman collision detection
function checkWingmanCollisions() {
  if (!isGameMode) return;
  
  const wingmen = [...document.querySelectorAll('.wingman')];
  if (wingmen.length === 0) return;
  
  // Check wingman collisions with enemies
  const meteors = [...document.querySelectorAll('.meteor:not([data-type])')];
  const planes = [...document.querySelectorAll('img[data-type="plane"]')];
  const missiles = [...document.querySelectorAll('img[data-type="missile"]')];
  
  wingmen.forEach(wingman => {
    if (!document.body.contains(wingman)) return;
    
    // Wingmen have shield? They're invulnerable
    if (planeHasShield) return;
    
    // Wingmen are tougher - they can take 2 hits
    if (!wingman.dataset.health) {
      wingman.dataset.health = '2';
    }
    
    const wRect = wingman.getBoundingClientRect();
    const wCX = (wRect.left + wRect.right) / 2;
    const wCY = (wRect.top + wRect.bottom) / 2;
    
    // Check meteor collision (smaller hitbox for wingmen)
    for (const meteor of meteors) {
      if (!document.body.contains(meteor)) continue;
      const mRect = meteor.getBoundingClientRect();
      const mCX = (mRect.left + mRect.right) / 2;
      const mCY = (mRect.top + mRect.bottom) / 2;
      const dist = Math.hypot(wCX - mCX, wCY - mCY);
      
      if (dist < 28) { // Reduced from 35
        triggerExplosion(mCX, mCY, "darkgray");
        meteor.remove();
        
        // Take damage
        wingman.dataset.health = (parseInt(wingman.dataset.health) - 1).toString();
        if (parseInt(wingman.dataset.health) <= 0) {
          destroyWingman(wingman);
        } else {
          // Visual feedback - flash red
          const img = wingman.querySelector('img');
          img.style.filter = 'drop-shadow(0 0 15px red) drop-shadow(0 0 25px rgba(255, 0, 0, 0.8)) hue-rotate(0deg)';
          setTimeout(() => {
            img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
          }, 200);
        }
        return;
      }
    }
    
    // Check plane collision (smaller hitbox)
    for (const plane of planes) {
      if (!document.body.contains(plane)) continue;
      const pRect = plane.getBoundingClientRect();
      const pCX = (pRect.left + pRect.right) / 2;
      const pCY = (pRect.top + pRect.bottom) / 2;
      const dist = Math.hypot(wCX - pCX, wCY - pCY);
      
      if (dist < 28) {
        triggerExplosion(pCX, pCY, "darkorange");
        plane.remove();
        if (currentPlanes > 0) currentPlanes--;
        
        wingman.dataset.health = (parseInt(wingman.dataset.health) - 1).toString();
        if (parseInt(wingman.dataset.health) <= 0) {
          destroyWingman(wingman);
        } else {
          const img = wingman.querySelector('img');
          img.style.filter = 'drop-shadow(0 0 15px red) drop-shadow(0 0 25px rgba(255, 0, 0, 0.8)) hue-rotate(0deg)';
          setTimeout(() => {
            img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
          }, 200);
        }
        return;
      }
    }
    
    // Check missile collision (smaller hitbox)
    for (const missile of missiles) {
      if (!document.body.contains(missile)) continue;
      const missRect = missile.getBoundingClientRect();
      const missCX = (missRect.left + missRect.right) / 2;
      const missCY = (missRect.top + missRect.bottom) / 2;
      const dist = Math.hypot(wCX - missCX, wCY - missCY);
      
      if (dist < 25) {
        triggerExplosion(missCX, missCY, "red");
        missile.remove();
        if (currentMissiles > 0) currentMissiles--;
        
        wingman.dataset.health = (parseInt(wingman.dataset.health) - 1).toString();
        if (parseInt(wingman.dataset.health) <= 0) {
          destroyWingman(wingman);
        } else {
          const img = wingman.querySelector('img');
          img.style.filter = 'drop-shadow(0 0 15px red) drop-shadow(0 0 25px rgba(255, 0, 0, 0.8)) hue-rotate(0deg)';
          setTimeout(() => {
            img.style.filter = 'drop-shadow(0 0 10px cyan) drop-shadow(0 0 20px rgba(0, 255, 255, 0.6)) hue-rotate(180deg)';
          }, 200);
        }
        return;
      }
    }
  });
}

function endGame() {
  isGameLive = true;

  gameOverlay.classList.remove('hidden');
  finalScoreElem.textContent = score.toString();
  finalTimeElem.textContent = formatTime(gameTime);
  document.getElementById('final-level').textContent = currentLevel.toString();
  uiPanel.classList.add('hidden');

  // Set motivational messages based on level
  setGameOverMessage(currentLevel);

  stopGameTimers();
  stopMissileSpawn();
  stopPowerupSpawn();
  stopEnemyPlaneSpawn();
  stopMeteorSpawn(); // Stop meteor spawning on game over

  document.getElementById('purple-bar-outer').style.display = 'none';
  document.getElementById('purple-bar-inner').style.width = '0%';

  purpleOrbCount = 0

  planeHasShield = false;
  setShieldActive(false);
  planeShieldElem.style.display = 'none';
  stopShieldTimer();

  clearExistingObjects();
  
  // Reset upgrades only on full game over
  if (typeof resetUpgrades !== 'undefined') {
    resetUpgrades();
  }
}

function setGameOverMessage(level) {
  const emojiEl = document.getElementById('game-over-emoji');
  const titleEl = document.getElementById('game-over-title');
  const subtitleEl = document.getElementById('game-over-subtitle');
  const messageEl = document.getElementById('game-over-message');
  const thankYouSection = document.getElementById('thank-you-section');

  const messages = {
    1: [
      "Everyone starts somewhere! Keep practicing, pilot.",
      "Not bad for a first try! You can do better though.",
      "Rookie mistake! Try again and show us what you've got.",
      "Keep your head up! Every expert was once a beginner."
    ],
    2: [
      "Good progress! You're getting the hang of it.",
      "Not bad at all! Keep pushing forward.",
      "You're improving! Just need a bit more practice.",
      "Level 2 already? You've got potential!"
    ],
    3: [
      "Impressive! You're a natural pilot.",
      "Great job! You're halfway to mastery.",
      "Solid performance! Keep up the momentum.",
      "You're doing great! Don't give up now."
    ],
    4: [
      "Outstanding! You're almost at the top!",
      "Excellent flying! Level 5 is within reach.",
      "Amazing skills! One more push to victory.",
      "You're a skilled pilot! So close to the end!"
    ],
    5: [
      "MISSION COMPLETE! You are the pilot we've been looking for!",
      "LEGENDARY! You've mastered the skies!",
      "PERFECT! Outstanding performance, ace pilot!",
      "PHENOMENAL! You've proven yourself worthy!"
    ]
  };

  if (level >= 5) {
    // Victory
    emojiEl.textContent = '🏆';
    titleEl.className = 'text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-400 bg-clip-text text-transparent';
    titleEl.textContent = 'Mission Complete!';
    subtitleEl.textContent = 'Victory Achieved';
    thankYouSection.classList.remove('hidden');
  } else {
    // Game Over
    emojiEl.textContent = '💥';
    titleEl.className = 'text-4xl font-bold mb-2 bg-gradient-to-r from-red-400 via-purple-400 to-pink-400 bg-clip-text text-transparent';
    titleEl.textContent = 'Game Over';
    subtitleEl.textContent = 'Mission Failed';
    thankYouSection.classList.add('hidden');
  }

  const levelMessages = messages[level] || messages[1];
  const randomMessage = levelMessages[Math.floor(Math.random() * levelMessages.length)];
  messageEl.textContent = randomMessage;
}

function rectsIntersect(r1, r2) {
  const shrinkFactor = 0.35;
  const r1W = r1.width * shrinkFactor, r1H = r1.height * shrinkFactor;
  return !(
    r2.left > r1.right - r1W ||
    r2.right < r1.left + r1W ||
    r2.top > r1.bottom - r1H ||
    r2.bottom < r1.top + r1H
  );
}

requestAnimationFrame(checkCollisions);