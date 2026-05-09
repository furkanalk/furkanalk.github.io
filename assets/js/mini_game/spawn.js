let missileSpawnInterval;
let powerupSpawnInterval;
let enemyPlaneInterval;
let meteorSpawnInterval;

setInterval(()=>{
  if(debugMode || document.hidden || isGameLive) return;
  
  // Mobile detection - reduce spawns significantly
  const isMobile = window.innerWidth < 768;
  
  if (isMobile) {
    // On mobile: only spawn 1 meteor every 2 seconds
    if (Math.random() < 0.3) {
      createRandomMeteor();
    }
  } else {
    // On desktop: normal spawn rate
    if(currentLevel>=5) {
      createRandomMeteor();
    }
    createRandomMeteor();
  }
},600);

setInterval(()=>{
  if(websiteMode) {
    // Mobile detection - reduce plane spawns
    const isMobile = window.innerWidth < 768;
    
    if (!isMobile || Math.random() < 0.4) {
      createSpecialObject("plane");
    }
  }
},5000);

function startMeteorSpawn(){
  if(websiteMode) {
    meteorSpawnInterval = setInterval(() => {
      createRandomMeteor();
    }, 300);  
  }
}
function startMissileSpawn(){
  if (currentMissiles < 8) {
    missileSpawnInterval = setInterval(() => {
      createSpecialObject("missile");
    }, 3000);  
  }
}
function startEnemyPlaneSpawn(){
  if (currentPlanes < 5) {
    enemyPlaneInterval = setInterval(() => {
      createSpecialObject("plane");
    }, 3000);
  }
}
function startPowerupSpawn() {
  powerupSpawnInterval = setInterval(() => {
    const rnd = Math.random();

    const SPAWN_CHANCES = {
      powerup: 0.58,
      heart: 0.70,
      flare: 1.00
    };

    if (rnd < SPAWN_CHANCES.powerup) {
      createSpecialObject("powerup");
    } else if (rnd < SPAWN_CHANCES.heart) {
      if (heartCount < 3) createSpecialObject("heart");
    } else {
      if (flareCount < 3) createSpecialObject("flare");
    }
  }, 20000);
}

function stopMeteorSpawn(){
  clearInterval(meteorSpawnInterval);
}
function stopMissileSpawn(){
  clearInterval(missileSpawnInterval);
}
function stopEnemyPlaneSpawn(){
  clearInterval(enemyPlaneInterval);
}
function stopPowerupSpawn(){
  clearInterval(powerupSpawnInterval);
}

function startSpawns() {
  if (!debugMode && isGameMode && !isGameLive && !planeDestroyed && !document.hidden) {
    startMissileSpawn();
    startPowerupSpawn();
    startEnemyPlaneSpawn();
  }
}