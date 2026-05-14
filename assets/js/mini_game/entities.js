currentPlanes = 0;
currentMissiles = 0;

// Entity limits for performance - scales with level
function getMaxMissiles() {
  if (typeof currentLevel === "undefined") return 5;
  if (currentLevel >= 5) return 7;
  if (currentLevel >= 3) return 6;
  return 5;
}

function getMaxPlanes() {
  if (typeof currentLevel === "undefined") return 3;
  if (currentLevel >= 5) return 5;
  if (currentLevel >= 3) return 4;
  return 3;
}

const MAX_METEORS = 10;
const MAX_POWERUPS = 4;

function createEntityElement(type) {
  // Special case for upgrade - use emoji div
  if (type === "upgrade") {
    const div = document.createElement("div");
    div.setAttribute("data-type", "upgrade");
    div.textContent = "⚙️";
    div.style.fontSize = "32px";
    div.style.position = "fixed";
    div.style.pointerEvents = "none";
    div.style.zIndex = "5000";
    div.style.display = "flex";
    div.style.alignItems = "center";
    div.style.justifyContent = "center";
    div.style.width = "40px";
    div.style.height = "40px";
    return div;
  }
  
  const img = document.createElement("img");
  let src;

  if (type === "missile") {
    src = "assets/images/mini_game/final/missile.png";
    img.setAttribute("data-type", "missile");
    img.style.width = "35px";
    img.style.height = "20px";
    currentMissiles++;
  } else if (type === "plane") {
    const options =
      [
        "assets/images/mini_game/final/enemy_plane_one.png",
        "assets/images/mini_game/final/enemy_plane_two.png",
        "assets/images/mini_game/final/enemy_plane_three.png"
      ];
    src = options[Math.floor(Math.random() * options.length)];
    img.setAttribute("data-type", "plane");
    img.style.width = "50px";
    img.style.height = "40px";
    currentPlanes++;
  } else if (type === "powerup") {
    src = "assets/images/mini_game/final/sheild.png";
    img.setAttribute("data-type", "powerup");
    img.style.width = "32px";
    img.style.height = "32px";
  } else if (type === "heart") {
    src = "assets/images/mini_game/final/heart.png";
    img.setAttribute("data-type", "heart");
    img.style.width = "32px";
    img.style.height = "32px";
  } else if (type === "flare") {
    src = "assets/images/mini_game/final/flare.png";
    img.setAttribute("data-type", "flare");
    img.style.width = "32px";
    img.style.height = "32px";
  } else {
    src = "assets/images/mini_game/svg/default.svg";
  }

  img.src = src;
  img.style.position = "fixed";
  img.style.pointerEvents = "none";
  img.style.zIndex = "5000";
  return img;
}

// Check if entity is off-screen for cleanup
function isOffScreen(x, y, margin = 100) {
  return x < -margin || x > window.innerWidth + margin ||
         y < -margin || y > window.innerHeight + margin;
}

// Count current entities
function getCurrentEntityCount(type) {
  if (!type) {
    // Count meteors (elements with meteor class but no data-type)
    return document.querySelectorAll('.meteor:not([data-type])').length;
  }
  // Upgrade is a div, others are img
  if (type === "upgrade") {
    return document.querySelectorAll(`div[data-type="${type}"]`).length;
  }
  return document.querySelectorAll(`img[data-type="${type}"]`).length;
}

function createSpecialObject(type) {
  // If PixiJS is active in game mode, delegate to PixiJS creation
  if (typeof isGameMode !== 'undefined' && isGameMode && typeof isPixiActive !== 'undefined' && isPixiActive()) {
    return createPixiEntity(type);
  }
  
  // Check entity limits before spawning
  if (type === "missile" && currentMissiles >= getMaxMissiles()) return null;
  if (type === "plane" && currentPlanes >= getMaxPlanes()) return null;
  if (!type && getCurrentEntityCount("meteor") >= MAX_METEORS) return null;
  
  if ((type === "powerup" || type === "heart" || type === "flare" || type === "upgrade")) {
    const currentCount = getCurrentEntityCount("powerup") + getCurrentEntityCount("heart") + getCurrentEntityCount("flare") + getCurrentEntityCount("upgrade");
    if (currentCount >= MAX_POWERUPS) {
      return null;
    }
  }
  const img = createEntityElement(type);

  img.classList.add("meteor");

  const edge = Math.floor(Math.random() * 4);
  let startX, startY;
  if (edge === 0) {
    startX = -50;
    startY = Math.random() * window.innerHeight;
  } else if (edge === 1) {
    startX = window.innerWidth + 50;
    startY = Math.random() * window.innerHeight;
  } else if (edge === 2) {
    startX = Math.random() * window.innerWidth;
    startY = -50;
  } else {
    startX = Math.random() * window.innerWidth;
    startY = window.innerHeight + 50;
  }
  img.style.left = startX + "px";
  img.style.top = startY + "px";

  const scale = Math.random() * 0.3 + 0.7;
  img.style.transformOrigin = "center center";

  document.body.appendChild(img);

  if (type === "plane") {
    let endX = (edge === 0) ? window.innerWidth + 50 :
      (edge === 1) ? -50 :
        Math.random() * window.innerWidth;
    let endY = (edge === 2) ? window.innerHeight + 50 :
      (edge === 3) ? -50 :
        Math.random() * window.innerHeight;

    let dx = endX - startX;
    let dy = endY - startY;
    let planeAngle = Math.atan2(dy, dx) * (180 / Math.PI);
    // GPU accelerated transform
    img.style.transform = `translate3d(-50%,-50%,0) rotate(${planeAngle}deg) scale(${scale})`;
    img.style.willChange = 'transform';

    // let duration = (typeof currentLevel !== "undefined" && currentLevel >= 3)
    //  	? (Math.random() * 7 + 3)
    //  	: (Math.random() * 10 + 5);
    let duration = (Math.random() * 10 + 5);
    if (typeof currentLevel !== "undefined") {
      img.style.transition = `transform ${duration}s linear`;
      setTimeout(() => {
        // GPU accelerated movement
        img.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${planeAngle}deg) scale(${scale})`;
      }, 50);

      img.addEventListener("transitionend", () => img.remove());
      if (currentPlanes > 0) currentPlanes--;
    }

  } else if (type === "missile") {
    let missileX = startX, missileY = startY;
    let headingAngle = 0;
    let isLockedOn = true;
    const lockDistance = 50;

    function animateMissile() {
      if (!document.body.contains(img)) return;
      
      // Off-screen cleanup
      if (isOffScreen(missileX, missileY, 150)) {
        img.remove();
        if (currentMissiles > 0) currentMissiles--;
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
          let speed = 2.0;
          if (typeof currentLevel !== "undefined") {
            if (currentLevel >= 5) speed = 3.0;
            else if (currentLevel >= 4) speed = 2.8;
            else if (currentLevel >= 3) speed = 2.5;
            else if (currentLevel >= 2) speed = 2.2;
          }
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

            if (distance < lockDistance) {
              isLockedOn = false;
              if (typeof isGameMode !== "undefined" && isGameMode) {
                score += 10;
                scoreValueElem.textContent = score.toString();
              }
            }
          }
          // Dynamic missile speed based on level
          let speed = 2.0; // Level 1
          if (typeof currentLevel !== "undefined") {
            if (currentLevel >= 5) speed = 3.0;
            else if (currentLevel >= 4) speed = 2.8;
            else if (currentLevel >= 3) speed = 2.5;
            else if (currentLevel >= 2) speed = 2.2;
          }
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
      // Use translate3d for GPU acceleration
      img.style.transform = `translate3d(-50%,-50%,0) rotate(${deg}deg)`;
      img.style.willChange = 'transform';
      requestAnimationFrame(animateMissile);
    }
    requestAnimationFrame(animateMissile);

  } else {
    const endX = (edge === 0) ? window.innerWidth + 50 :
      (edge === 1) ? -50 :
        Math.random() * window.innerWidth;
    const endY = (edge === 2) ? window.innerHeight + 50 :
      (edge === 3) ? -50 :
        Math.random() * window.innerHeight;
    let duration = Math.random() * 15 + 10;
    if (typeof currentLevel !== "undefined" && currentLevel >= 4 && type === "flare") {
      duration = Math.random() * 12 + 6;
    }
    img.style.transition = `transform ${duration}s linear`;
    img.style.willChange = 'transform';
    setTimeout(() => {
      const dx = endX - startX;
      const dy = endY - startY;
      // GPU accelerated transform
      img.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${scale})`;
    }, 50);

    img.addEventListener("transitionend", () => img.remove());
  }

  return img;
}