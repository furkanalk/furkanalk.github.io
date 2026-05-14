let missileSpawnInterval;
let powerupSpawnInterval;
let enemyPlaneInterval;
let meteorSpawnInterval;

setInterval(()=>{
  if(debugMode || document.hidden || isGameLive || isGameMode) return;
  
  // Mobile detection - reduce spawns significantly
  const isMobile = window.innerWidth < 768;
  
  if (isMobile) {
    // On mobile: only spawn 1 meteor every 4 seconds with 15% chance
    if (Math.random() < 0.15) {
      createRandomMeteor();
    }
  } else {
    // On desktop: reduced spawn rate with 30% chance
    if (Math.random() < 0.3) {
      createRandomMeteor();
    }
  }
},1500); // Increased from 1200ms to 1500ms

setInterval(()=>{
  if(websiteMode && !isGameMode) {
    // Mobile detection - reduce plane spawns
    const isMobile = window.innerWidth < 768;
    
    if (isMobile) {
      // Mobile: 20% chance
      if (Math.random() < 0.2) {
        createSpecialObject("plane");
      }
    } else {
      // Desktop: 40% chance
      if (Math.random() < 0.4) {
        createSpecialObject("plane");
      }
    }
  }
},10000); // Increased from 8000ms to 10000ms

function startMeteorSpawn(){
  if(isGameMode) {
    // Dynamic meteor spawn rate based on level
    function spawnMeteor() {
      if (!isGameMode) return;
      
      // Level-based spawn intervals
      let interval = 600; // Level 1
      if (typeof currentLevel !== "undefined") {
        if (currentLevel >= 5) interval = 300;
        else if (currentLevel >= 4) interval = 350;
        else if (currentLevel >= 3) interval = 400;
        else if (currentLevel >= 2) interval = 500;
      }
      
      // Spawn with 60% chance
      if (Math.random() < 0.6) {
        createRandomMeteor();
      }
      
      meteorSpawnInterval = setTimeout(spawnMeteor, interval);
    }
    spawnMeteor();
  }
}
function startMissileSpawn(){
  // Dynamic missile spawn based on level
  function spawnMissile() {
    if (!isGameMode) return;
    
    let interval = 3500; // Level 1
    if (typeof currentLevel !== "undefined") {
      if (currentLevel >= 5) interval = 1800;
      else if (currentLevel >= 4) interval = 2000;
      else if (currentLevel >= 3) interval = 2500;
      else if (currentLevel >= 2) interval = 3000;
    }
    
    createSpecialObject("missile");
    missileSpawnInterval = setTimeout(spawnMissile, interval);
  }
  spawnMissile();
}
function startEnemyPlaneSpawn(){
  // Dynamic enemy plane spawn based on level
  function spawnPlane() {
    if (!isGameMode) return;
    
    let interval = 4000; // Level 1
    if (typeof currentLevel !== "undefined") {
      if (currentLevel >= 5) interval = 2000;
      else if (currentLevel >= 4) interval = 2500;
      else if (currentLevel >= 3) interval = 3000;
      else if (currentLevel >= 2) interval = 3500;
    }
    
    createSpecialObject("plane");
    enemyPlaneInterval = setTimeout(spawnPlane, interval);
  }
  spawnPlane();
}
function startPowerupSpawn() {
  function schedulePowerupSpawn() {
    if (!isGameMode) {
      console.log("Powerup spawn skipped: not in game mode");
      return;
    }
    
    const rnd = Math.random();

    // Check if all upgrades are maxed
    const allUpgradesMaxed = (typeof fireUpgradeLevel !== 'undefined' && typeof flareUpgradeLevel !== 'undefined' && typeof shieldUpgradeLevel !== 'undefined') &&
                             (fireUpgradeLevel >= 3 && flareUpgradeLevel >= 3 && shieldUpgradeLevel >= 1);
    
    if (allUpgradesMaxed) {
      // No upgrade spawns, redistribute: Shield: 62.5%, Heart: 12.5%, Flare: 25%
      if (rnd < 0.625) {
        createSpecialObject("powerup");
      } else if (rnd < 0.75) {
        if (heartCount < 3) {
          createSpecialObject("heart");
        }
      } else {
        if (flareCount < 3) {
          createSpecialObject("flare");
        }
      }
    } else {
      // Normal spawn with upgrade: Shield: 50%, Heart: 10%, Flare: 20%, Upgrade: 20%
      if (rnd < 0.50) {
        createSpecialObject("powerup");
      } else if (rnd < 0.60) {
        if (heartCount < 3) {
          createSpecialObject("heart");
        }
      } else if (rnd < 0.80) {
        if (flareCount < 3) {
          createSpecialObject("flare");
        }
      } else {
        createSpecialObject("upgrade");
      }
    }
    
    // Level-based powerup spawn delay (harder levels = fewer powerups)
    let minDelay = 10000, maxDelay = 15000; // Level 1-2
    if (typeof currentLevel !== "undefined") {
      if (currentLevel >= 5) {
        minDelay = 15000; maxDelay = 20000;
      } else if (currentLevel >= 3) {
        minDelay = 12000; maxDelay = 18000;
      }
    }
    
    const nextDelay = Math.random() * (maxDelay - minDelay) + minDelay;
    powerupSpawnInterval = setTimeout(schedulePowerupSpawn, nextDelay);
  }
  
  schedulePowerupSpawn();
}

function stopMeteorSpawn(){
  clearTimeout(meteorSpawnInterval);
  clearInterval(meteorSpawnInterval);
}
function stopMissileSpawn(){
  clearTimeout(missileSpawnInterval);
  clearInterval(missileSpawnInterval);
}
function stopEnemyPlaneSpawn(){
  clearTimeout(enemyPlaneInterval);
  clearInterval(enemyPlaneInterval);
}
function stopPowerupSpawn(){
  clearTimeout(powerupSpawnInterval);
}

function startSpawns() {
  console.log("startSpawns called", { debugMode, isGameMode, planeDestroyed, documentHidden: document.hidden });
  if (!debugMode && isGameMode && !planeDestroyed && !document.hidden) {
    console.log("Starting all spawns...");
    startMeteorSpawn();
    startMissileSpawn();
    startPowerupSpawn();
    startEnemyPlaneSpawn();
  } else {
    console.log("Spawn conditions not met");
  }
}