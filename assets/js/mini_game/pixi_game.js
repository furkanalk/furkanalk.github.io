// PixiJS Game Engine - High Performance Rendering
// This replaces DOM-based rendering with WebGL/Canvas2D

let pixiApp = null;
let pixiContainer = null;
let pixiEnabled = false;

// Sprite pools for better performance
const spritePool = {
  meteors: [],
  missiles: [],
  planes: [],
  bullets: [],
  particles: []
};

// Active entities
const activeEntities = {
  player: null,
  meteors: [],
  missiles: [],
  planes: [],
  bullets: [],
  particles: [],
  powerups: [],
  wingmen: [],
  enemyFire: []
};

// Textures
const textures = {};

// Initialize PixiJS application
function initPixiGame() {
  if (pixiApp) return; // Already initialized
  
  console.log('🚀 Initializing PixiJS game engine...');
  
  // Create PixiJS application
  pixiApp = new PIXI.Application({
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundAlpha: 0, // Transparent background - let CSS handle the space background
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    powerPreference: 'high-performance'
  });
  
  // Add canvas to page
  pixiApp.view.id = 'pixi-game-canvas';
  pixiApp.view.style.position = 'fixed';
  pixiApp.view.style.top = '0';
  pixiApp.view.style.left = '0';
  pixiApp.view.style.width = '100%';
  pixiApp.view.style.height = '100%';
  pixiApp.view.style.zIndex = '5000'; // Same as DOM entities (5000), below UI (9000+)
  pixiApp.view.style.pointerEvents = 'none'; // Let clicks pass through
  
  // Prepend to body
  document.body.insertBefore(pixiApp.view, document.body.firstChild);
  
  // Create main container
  pixiContainer = new PIXI.Container();
  pixiApp.stage.addChild(pixiContainer);
  
  // Load textures
  loadTextures();
  
  // Handle window resize
  window.addEventListener('resize', onPixiResize);
  
  // Start game loop
  startPixiGameLoop();
  
  pixiEnabled = true;
  console.log('✅ PixiJS initialized successfully');
}

function loadTextures() {
  // Load textures with correct file names
  try {
    textures.player = PIXI.Texture.from('assets/images/mini_game/final/purple_plane.png');
    textures.missile = PIXI.Texture.from('assets/images/mini_game/final/missile.png');
    textures.enemyPlane1 = PIXI.Texture.from('assets/images/mini_game/final/enemy_plane_one.png');
    textures.enemyPlane2 = PIXI.Texture.from('assets/images/mini_game/final/enemy_plane_two.png');
    textures.enemyPlane3 = PIXI.Texture.from('assets/images/mini_game/final/enemy_plane_three.png');
    textures.shield = PIXI.Texture.from('assets/images/mini_game/final/sheild.png');
    textures.heart = PIXI.Texture.from('assets/images/mini_game/final/heart.png');
    textures.flare = PIXI.Texture.from('assets/images/mini_game/final/flare.png');
    textures.useGraphics = false;
    console.log('✅ Textures loaded from images');
  } catch (error) {
    console.warn('⚠️ Texture loading failed, using fallback graphics:', error);
    textures.useGraphics = true;
  }
}

function onPixiResize() {
  if (!pixiApp) return;
  pixiApp.renderer.resize(window.innerWidth, window.innerHeight);
}

// Create player sprite
function createPixiPlayer() {
  if (!pixiEnabled || activeEntities.player) return;
  
  let playerSprite;
  
  if (textures.useGraphics || !textures.player) {
    // Fallback: Draw triangle for player
    playerSprite = new PIXI.Graphics();
    playerSprite.beginFill(0xaa00ff);
    playerSprite.moveTo(20, 0);
    playerSprite.lineTo(-15, -10);
    playerSprite.lineTo(-15, 10);
    playerSprite.closePath();
    playerSprite.endFill();
  } else {
    playerSprite = new PIXI.Sprite(textures.player);
  }
  
  playerSprite.anchor = { x: 0.5, y: 0.5 };
  playerSprite.scale.set(0.55); // Slightly bigger player
  playerSprite.x = window.innerWidth / 2;
  playerSprite.y = window.innerHeight / 2;
  
  pixiContainer.addChild(playerSprite);
  activeEntities.player = playerSprite;
  
  // Hide DOM airplane when using PixiJS
  if (typeof airplane !== 'undefined') {
    airplane.style.display = 'none'; // Completely remove from layout
  }
  
  return playerSprite;
}

// Update player position from plane.js coordinates
function updatePixiPlayer(x, y, rotation) {
  if (!pixiEnabled || !activeEntities.player) return;
  
  activeEntities.player.x = x;
  activeEntities.player.y = y;
  activeEntities.player.rotation = rotation * Math.PI / 180;
}

// Create meteor sprite
function createPixiMeteor(x, y, targetX, targetY, duration) {
  if (!pixiEnabled) return null;
  
  // Create random polygon meteor shape
  const meteor = new PIXI.Graphics();
  const numPoints = Math.floor(Math.random() * 4) + 5;
  const points = [];
  
  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2;
    const radius = Math.random() * 5 + 10;
    points.push({
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle)
    });
  }
  
  // Random color (white or gray)
  const colorChance = Math.random();
  const fillColor = colorChance < 0.5 ? 0xffffff : 0x888888 + Math.floor(Math.random() * 0x333333);
  
  meteor.beginFill(fillColor, colorChance < 0.5 ? 1 : 0.5);
  meteor.lineStyle(2, 0x888888);
  meteor.drawPolygon(points.flatMap(p => [p.x, p.y]));
  meteor.endFill();
  
  meteor.x = x;
  meteor.y = y;
  meteor.rotation = Math.random() * Math.PI * 2;
  meteor.scale.set(1.3); // Slightly bigger meteors
  meteor.userData = { startTime: Date.now(), duration: duration * 1000, startX: x, startY: y, endX: targetX, endY: targetY };
  
  pixiContainer.addChild(meteor);
  activeEntities.meteors.push(meteor);
  
  return meteor;
}

// Helper function for meteor spawn from meteor.js
function createPixiMeteorFromSpawn() {
  if (!pixiEnabled) return null;
  
  // Random spawn position from edge
  const edge = Math.floor(Math.random() * 4);
  let startX, startY, endX, endY;
  
  if (edge === 0) { // Left
    startX = -50;
    startY = Math.random() * window.innerHeight;
    endX = window.innerWidth + 50;
    endY = Math.random() * window.innerHeight;
  } else if (edge === 1) { // Right
    startX = window.innerWidth + 50;
    startY = Math.random() * window.innerHeight;
    endX = -50;
    endY = Math.random() * window.innerHeight;
  } else if (edge === 2) { // Top
    startX = Math.random() * window.innerWidth;
    startY = -50;
    endX = Math.random() * window.innerWidth;
    endY = window.innerHeight + 50;
  } else { // Bottom
    startX = Math.random() * window.innerWidth;
    startY = window.innerHeight + 50;
    endX = Math.random() * window.innerWidth;
    endY = -50;
  }
  
  const duration = Math.random() * 10 + 5;
  return createPixiMeteor(startX, startY, endX, endY, duration);
}

// Update all meteors (called from game loop)
function updatePixiMeteors() {
  if (!pixiEnabled) return;
  
  const now = Date.now();
  for (let i = activeEntities.meteors.length - 1; i >= 0; i--) {
    const meteor = activeEntities.meteors[i];
    if (!meteor.userData) continue;
    
    const elapsed = now - meteor.userData.startTime;
    const progress = Math.min(elapsed / meteor.userData.duration, 1);
    
    meteor.x = meteor.userData.startX + (meteor.userData.endX - meteor.userData.startX) * progress;
    meteor.y = meteor.userData.startY + (meteor.userData.endY - meteor.userData.startY) * progress;
    meteor.rotation += 0.02; // Slow rotation
    
    // Remove if animation complete
    if (progress >= 1) {
      pixiContainer.removeChild(meteor);
      meteor.destroy();
      activeEntities.meteors.splice(i, 1);
    }
  }
}

// General entity creation from spawn system
function createPixiEntity(type) {
  if (!pixiEnabled) return null;
  
  // Check entity limits
  if (type === "missile" && typeof currentMissiles !== 'undefined' && typeof getMaxMissiles !== 'undefined') {
    if (currentMissiles >= getMaxMissiles()) return null;
  }
  if (type === "plane" && typeof currentPlanes !== 'undefined' && typeof getMaxPlanes !== 'undefined') {
    if (currentPlanes >= getMaxPlanes()) return null;
  }
  
  // Spawn from random edge
  const edge = Math.floor(Math.random() * 4);
  let startX, startY;
  
  if (edge === 0) { // Left
    startX = -50;
    startY = Math.random() * window.innerHeight;
  } else if (edge === 1) { // Right
    startX = window.innerWidth + 50;
    startY = Math.random() * window.innerHeight;
  } else if (edge === 2) { // Top
    startX = Math.random() * window.innerWidth;
    startY = -50;
  } else { // Bottom
    startX = Math.random() * window.innerWidth;
    startY = window.innerHeight + 50;
  }
  
  if (type === "missile") {
    return createPixiMissile(startX, startY);
  } else if (type === "plane") {
    return createPixiEnemyPlaneFromSpawn(startX, startY);
  } else if (type === "powerup" || type === "heart" || type === "flare" || type === "upgrade") {
    return createPixiPowerupFromSpawn(startX, startY, type);
  }
  
  return null;
}

// Create missile sprite
function createPixiMissile(x, y) {
  if (!pixiEnabled) return null;
  
  let missile;
  
  if (textures.useGraphics || !textures.missile) {
    // Fallback: Draw elongated diamond for missile
    missile = new PIXI.Graphics();
    missile.beginFill(0xffaa00);
    missile.moveTo(12, 0);
    missile.lineTo(0, -4);
    missile.lineTo(-8, 0);
    missile.lineTo(0, 4);
    missile.closePath();
    missile.endFill();
  } else {
    missile = new PIXI.Sprite(textures.missile);
  }
  
  missile.anchor = { x: 0.5, y: 0.5 };
  missile.scale.set(0.063); // 30% smaller (0.09 * 0.7)
  missile.x = x;
  missile.y = y;
  
  // Get player position for tracking
  const playerX = typeof airplaneX !== 'undefined' ? airplaneX : window.innerWidth / 2;
  const playerY = typeof airplaneY !== 'undefined' ? airplaneY : window.innerHeight / 2;
  
  // Calculate initial angle towards player
  const angle = Math.atan2(playerY - y, playerX - x);
  missile.rotation = angle;
  
  // Level-based speed
  let baseSpeed = 2;
  if (typeof currentLevel !== 'undefined') {
    if (currentLevel >= 5) baseSpeed = 3.5;
    else if (currentLevel >= 4) baseSpeed = 3;
    else if (currentLevel >= 3) baseSpeed = 2.5;
  }
  
  missile.userData = {
    type: 'missile',
    speed: baseSpeed,
    targetX: playerX,
    targetY: playerY,
    tracking: true
  };
  
  pixiContainer.addChild(missile);
  activeEntities.missiles.push(missile);
  
  // Increment counter
  if (typeof currentMissiles !== 'undefined') currentMissiles++;
  
  return missile;
}

// Create enemy plane sprite from spawn
function createPixiEnemyPlaneFromSpawn(x, y) {
  if (!pixiEnabled) return null;
  
  let plane;
  const planeType = Math.floor(Math.random() * 3);
  
  if (textures.useGraphics || !textures.enemyPlane1) {
    // Fallback: Draw triangle for enemy plane
    plane = new PIXI.Graphics();
    plane.beginFill(0xff3333);
    plane.moveTo(15, 0);
    plane.lineTo(-10, -8);
    plane.lineTo(-10, 8);
    plane.closePath();
    plane.endFill();
  } else {
    const textureName = planeType === 0 ? textures.enemyPlane1 : 
                        planeType === 1 ? textures.enemyPlane2 : textures.enemyPlane3;
    plane = new PIXI.Sprite(textureName);
  }
  
  plane.anchor = { x: 0.5, y: 0.5 };
  plane.x = x;
  plane.y = y;
  
  // Random scale - 30% smaller
  const scale = (0.30 + Math.random() * 0.08) * 0.7;
  plane.scale.set(scale);
  
  // Calculate movement towards random target or player
  const playerX = typeof airplaneX !== 'undefined' ? airplaneX : window.innerWidth / 2;
  const playerY = typeof airplaneY !== 'undefined' ? airplaneY : window.innerHeight / 2;
  
  // Level 3+: track player
  const shouldTrack = typeof currentLevel !== 'undefined' && currentLevel >= 3;
  
  let targetX, targetY;
  if (shouldTrack) {
    targetX = playerX;
    targetY = playerY;
  } else {
    // Random target on opposite side
    if (x < 0) targetX = window.innerWidth + 50;
    else if (x > window.innerWidth) targetX = -50;
    else targetX = Math.random() * window.innerWidth;
    
    if (y < 0) targetY = window.innerHeight + 50;
    else if (y > window.innerHeight) targetY = -50;
    else targetY = Math.random() * window.innerHeight;
  }
  
  const angle = Math.atan2(targetY - y, targetX - x);
  plane.rotation = angle;
  
  const speed = 1 + Math.random() * 0.5;
  
  plane.userData = {
    type: 'plane',
    planeType: planeType,
    speed: speed,
    tracking: shouldTrack,
    targetX: targetX,
    targetY: targetY,
    lastFireTime: Date.now(),
    fireInterval: 1500 + Math.random() * 1000, // Random fire interval
    firePattern: Math.floor(Math.random() * 4) // 0: rapid, 1: normal, 2: slow heavy, 3: burst
  };
  
  pixiContainer.addChild(plane);
  activeEntities.planes.push(plane);
  
  // Increment counter
  if (typeof currentPlanes !== 'undefined') currentPlanes++;
  
  return plane;
}

// Create explosion effect
function createPixiExplosion(x, y, color = 0xff6600) {
  if (!pixiEnabled) return;
  
  // Create particle burst
  const particleCount = 15;
  for (let i = 0; i < particleCount; i++) {
    const particle = new PIXI.Graphics();
    particle.beginFill(color);
    particle.drawCircle(0, 0, 2 + Math.random() * 2);
    particle.endFill();
    particle.x = x;
    particle.y = y;
    
    const angle = (i / particleCount) * Math.PI * 2;
    const speed = 2 + Math.random() * 4;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    
    particle.userData = {
      vx: vx,
      vy: vy,
      startTime: Date.now(),
      lifetime: 400 + Math.random() * 200
    };
    
    pixiContainer.addChild(particle);
    activeEntities.particles.push(particle);
  }
}

// Create player bullet
function createPixiPlayerBullet(x, y, angleOrRad, isTracking = false) {
  if (!pixiEnabled) return null;
  
  const bullet = new PIXI.Graphics();
  bullet.beginFill(0xaa00ff); // Purple color for player bullets
  bullet.drawCircle(0, 0, 3);
  bullet.endFill();
  
  bullet.x = x;
  bullet.y = y;
  
  // Handle both degrees and radians (if angle > 7, assume degrees)
  const angleRad = angleOrRad > 7 ? angleOrRad * Math.PI / 180 : angleOrRad;
  bullet.rotation = angleRad;
  
  bullet.userData = {
    type: 'playerBullet',
    speed: 8,
    tracking: isTracking
  };
  
  pixiContainer.addChild(bullet);
  activeEntities.bullets.push(bullet);
  
  return bullet;
}

// Create wingman sprite
function createPixiWingman(side) {
  if (!pixiEnabled) return null;
  
  let wingman;
  
  if (textures.useGraphics || !textures.player) {
    // Fallback: Draw triangle for wingman
    wingman = new PIXI.Graphics();
    wingman.beginFill(0x00ffff);
    wingman.moveTo(12, 0);
    wingman.lineTo(-9, -6);
    wingman.lineTo(-9, 6);
    wingman.closePath();
    wingman.endFill();
  } else {
    wingman = new PIXI.Sprite(textures.player);
  }
  
  wingman.anchor = { x: 0.5, y: 0.5 };
  wingman.scale.set(0.3); // Much smaller wingman
  
  // Create animated glow effect
  const glow = new PIXI.Graphics();
  glow.lineStyle(2, 0x00ffff, 0.8);
  glow.drawCircle(0, 0, 15);
  
  // Apply blur filter if available
  if (PIXI.filters && PIXI.filters.BlurFilter) {
    glow.filters = [new PIXI.filters.BlurFilter(2)];
  }
  
  wingman.addChild(glow);
  
  wingman.userData = {
    type: 'wingman',
    side: side, // 'left' or 'right'
    health: 2,
    lastFireTime: 0,
    fireInterval: 800,
    glowPhase: 0
  };
  
  pixiContainer.addChild(wingman);
  activeEntities.wingmen.push(wingman);
  
  return wingman;
}

// Update wingmen positions and behavior
function updatePixiWingmen() {
  if (!pixiEnabled || !activeEntities.player) return;
  
  const playerX = activeEntities.player.x;
  const playerY = activeEntities.player.y;
  const playerAngle = Math.atan2(
    (typeof targetY !== 'undefined' ? targetY : window.innerHeight / 2) - playerY,
    (typeof targetX !== 'undefined' ? targetX : window.innerWidth / 2) - playerX
  );
  
  const now = Date.now();
  
  for (let i = activeEntities.wingmen.length - 1; i >= 0; i--) {
    const wingman = activeEntities.wingmen[i];
    if (!wingman.userData) continue;
    
    // Position offset from player (closer positioning)
    const offsetDist = 45;
    const offsetAngle = wingman.userData.side === 'left' ? playerAngle + Math.PI / 2 : playerAngle - Math.PI / 2;
    
    const targetX = playerX + Math.cos(offsetAngle) * offsetDist;
    const targetY = playerY + Math.sin(offsetAngle) * offsetDist;
    
    // Smooth follow
    wingman.x += (targetX - wingman.x) * 0.15;
    wingman.y += (targetY - wingman.y) * 0.15;
    wingman.rotation = playerAngle;
    
    // Update glow animation
    wingman.userData.glowPhase += 0.1;
    const glow = wingman.children[0];
    if (glow) {
      // Check if wingman has shield
      const hasShield = typeof planeHasShield !== 'undefined' && planeHasShield;
      
      if (wingman.userData.health === 1) {
        // Damaged: red glow
        glow.clear();
        glow.lineStyle(2, 0xff0000, 0.6 + Math.sin(wingman.userData.glowPhase) * 0.2);
        glow.drawCircle(0, 0, 15);
      } else if (hasShield) {
        // Shielded: purple glow
        glow.clear();
        glow.lineStyle(2, 0xaa00ff, 0.7 + Math.sin(wingman.userData.glowPhase) * 0.3);
        glow.drawCircle(0, 0, 16);
        glow.lineStyle(1, 0xff00ff, 0.4);
        glow.drawCircle(0, 0, 19);
      } else {
        // Normal: cyan glow
        glow.clear();
        glow.lineStyle(2, 0x00ffff, 0.6 + Math.sin(wingman.userData.glowPhase) * 0.2);
        glow.drawCircle(0, 0, 15);
      }
    }
    
    // Auto-fire at enemies
    if (now - wingman.userData.lastFireTime >= wingman.userData.fireInterval) {
      fireWingmanBullet(wingman);
      wingman.userData.lastFireTime = now;
    }
  }
}

// Fire bullet from wingman
function fireWingmanBullet(wingman) {
  if (!pixiEnabled) return;
  
  // Find nearest enemy
  let nearestEnemy = null;
  let nearestDist = Infinity;
  
  for (const missile of activeEntities.missiles) {
    const dist = Math.hypot(missile.x - wingman.x, missile.y - wingman.y);
    if (dist < nearestDist && dist < 400) {
      nearestDist = dist;
      nearestEnemy = missile;
    }
  }
  
  for (const plane of activeEntities.planes) {
    const dist = Math.hypot(plane.x - wingman.x, plane.y - wingman.y);
    if (dist < nearestDist && dist < 400) {
      nearestDist = dist;
      nearestEnemy = plane;
    }
  }
  
  if (nearestEnemy) {
    const angle = Math.atan2(nearestEnemy.y - wingman.y, nearestEnemy.x - wingman.x);
    createPixiPlayerBullet(wingman.x, wingman.y, angle * 180 / Math.PI, false);
  }
}

// Damage wingman
function damagePixiWingman(wingman) {
  if (!wingman || !wingman.userData) return;
  
  wingman.userData.health--;
  
  if (wingman.userData.health <= 0) {
    // Destroy wingman
    createPixiExplosion(wingman.x, wingman.y, 0xff6600);
    const index = activeEntities.wingmen.indexOf(wingman);
    if (index > -1) activeEntities.wingmen.splice(index, 1);
    pixiContainer.removeChild(wingman);
    wingman.destroy();
    
    // Update UI
    if (typeof updateWingmanUI !== 'undefined') updateWingmanUI();
  } else {
    // Flash red
    wingman.tint = 0xff0000;
    setTimeout(() => {
      if (wingman.parent) wingman.tint = 0xffffff;
    }, 100);
  }
}

// Create powerup sprite from spawn
function createPixiPowerupFromSpawn(x, y, type) {
  if (!pixiEnabled) return null;
  
  let sprite;
  
  if (type === 'upgrade') {
    // Upgrade uses emoji text
    const text = new PIXI.Text('⚙️', {
      fontSize: 32,
      fill: 0xffffff
    });
    text.anchor.set(0.5);
    sprite = text;
  } else if (textures.useGraphics || !textures.shield) {
    // Fallback: Draw shapes for powerups
    sprite = new PIXI.Graphics();
    
    if (type === 'powerup' || type === 'shield') {
      // Shield: hexagon
      sprite.beginFill(0x00aaff);
      sprite.drawPolygon([
        0, -10,
        8, -5,
        8, 5,
        0, 10,
        -8, 5,
        -8, -5
      ]);
      sprite.endFill();
    } else if (type === 'heart') {
      // Heart: circle (simplified)
      sprite.beginFill(0xff0000);
      sprite.drawCircle(0, 0, 10);
      sprite.endFill();
    } else if (type === 'flare') {
      // Flare: diamond
      sprite.beginFill(0xffff00);
      sprite.drawPolygon([
        0, -10,
        7, 0,
        0, 10,
        -7, 0
      ]);
      sprite.endFill();
    }
  } else {
    const texture = type === 'powerup' ? textures.shield :
                    type === 'heart' ? textures.heart :
                    type === 'flare' ? textures.flare : null;
    
    if (!texture) return null;
    
    sprite = new PIXI.Sprite(texture);
  }
  
  if (sprite.anchor) {
    sprite.anchor.set(0.5);
  } else {
    sprite.pivot = { x: 0, y: 0 };
  }
  
  sprite.x = x;
  sprite.y = y;
  
  // Set appropriate scale for powerups
  let baseScale;
  if (type === 'upgrade') {
    baseScale = 0.3; // Small text
  } else {
    baseScale = 0.08; // Super tiny for images (shield, heart, flare)
  }
  sprite.scale.set(baseScale);
  
  // Calculate random floating movement
  const endX = Math.random() * window.innerWidth;
  const endY = Math.random() * window.innerHeight;
  const duration = 15000 + Math.random() * 10000; // 15-25 seconds
  
  sprite.userData = {
    type: 'powerup',
    powerupType: type,
    startTime: Date.now(),
    duration: duration,
    startX: x,
    startY: y,
    endX: endX,
    endY: endY,
    pulseOffset: Math.random() * Math.PI * 2, // Random pulse offset for variety
    baseScale: baseScale // Store base scale for pulse animation
  };
  
  pixiContainer.addChild(sprite);
  activeEntities.powerups.push(sprite);
  
  return sprite;
}

// Destroy PixiJS game
function destroyPixiGame() {
  if (!pixiApp) return;
  
  console.log('🛑 Destroying PixiJS game...');
  
  // Clear all entities
  activeEntities.meteors.forEach(m => m.destroy());
  activeEntities.missiles.forEach(m => m.destroy());
  activeEntities.planes.forEach(p => p.destroy());
  activeEntities.bullets.forEach(b => b.destroy());
  activeEntities.particles.forEach(p => p.destroy());
  activeEntities.powerups.forEach(p => p.destroy());
  activeEntities.wingmen.forEach(w => w.destroy());
  activeEntities.enemyFire.forEach(f => f.destroy());
  
  activeEntities.meteors = [];
  activeEntities.missiles = [];
  activeEntities.planes = [];
  activeEntities.bullets = [];
  activeEntities.particles = [];
  activeEntities.powerups = [];
  activeEntities.wingmen = [];
  activeEntities.enemyFire = [];
  activeEntities.player = null;
  
  // Show DOM airplane again
  if (typeof airplane !== 'undefined') {
    airplane.style.display = 'block';
  }
  
  // Remove canvas
  if (pixiApp.view && pixiApp.view.parentNode) {
    pixiApp.view.parentNode.removeChild(pixiApp.view);
  }
  
  // Destroy app
  pixiApp.destroy(true, { children: true, texture: false, baseTexture: false });
  pixiApp = null;
  pixiContainer = null;
  pixiEnabled = false;
  
  console.log('✅ PixiJS destroyed');
}

// Get PixiJS sprite from entity for collision detection
function getPixiSprite(entity) {
  // Helper to get sprite reference for collision checks
  return entity;
}

// Check if PixiJS is active
function isPixiActive() {
  return pixiEnabled && pixiApp !== null;
}

// PixiJS Collision Detection System
function checkPixiCollisions() {
  if (!pixiEnabled || !activeEntities.player) return;
  
  const playerX = activeEntities.player.x;
  const playerY = activeEntities.player.y;
  const playerRadius = 20; // Player hitbox radius
  const shieldRadius = 40;
  
  // Get invulnerability status from DOM airplane
  const isInvulnerable = typeof airplane !== 'undefined' && 
    (airplane.classList.contains('blinking') || airplane.style.visibility === 'hidden');
  const isPlayerDestroyed = typeof planeDestroyed !== 'undefined' && planeDestroyed;
  
  // Check ultimate wave collision with enemy fire particles
  const ultimateWave = typeof document !== 'undefined' ? document.getElementById('ultimate-wave') : null;
  if (ultimateWave && !ultimateWave.classList.contains('hidden')) {
    for (let i = activeEntities.enemyFire.length - 1; i >= 0; i--) {
      const fire = activeEntities.enemyFire[i];
      const distToPlayer = Math.hypot(fire.x - playerX, fire.y - playerY);
      
      // Ultimate wave has expanding radius (approx 300px max)
      if (distToPlayer < 300) {
        createPixiExplosion(fire.x, fire.y, 0xaa00ff);
        pixiContainer.removeChild(fire);
        fire.destroy();
        activeEntities.enemyFire.splice(i, 1);
      }
    }
  }
  
  // Check player bullet vs enemy collisions
  for (let i = activeEntities.bullets.length - 1; i >= 0; i--) {
    const bullet = activeEntities.bullets[i];
    if (!bullet.userData || bullet.userData.type !== 'playerBullet') continue;
    
    let bulletHit = false;
    
    // Check vs missiles
    for (let j = activeEntities.missiles.length - 1; j >= 0; j--) {
      const missile = activeEntities.missiles[j];
      const dist = Math.hypot(bullet.x - missile.x, bullet.y - missile.y);
      
      if (dist < 15) {
        // Destroy missile
        createPixiExplosion(missile.x, missile.y, 0xffaa00);
        pixiContainer.removeChild(missile);
        missile.destroy();
        activeEntities.missiles.splice(j, 1);
        if (typeof currentMissiles !== 'undefined') currentMissiles--;
        if (typeof addScore !== 'undefined') addScore(10);
        bulletHit = true;
        break;
      }
    }
    
    // Check vs enemy planes
    if (!bulletHit) {
      for (let j = activeEntities.planes.length - 1; j >= 0; j--) {
        const plane = activeEntities.planes[j];
        const dist = Math.hypot(bullet.x - plane.x, bullet.y - plane.y);
        
        if (dist < 25) {
          // Destroy plane
          createPixiExplosion(plane.x, plane.y, 0xff3300);
          pixiContainer.removeChild(plane);
          plane.destroy();
          activeEntities.planes.splice(j, 1);
          if (typeof currentPlanes !== 'undefined') currentPlanes--;
          if (typeof addScore !== 'undefined') addScore(25);
          bulletHit = true;
          break;
        }
      }
    }
    
    // Remove bullet if it hit something
    if (bulletHit) {
      pixiContainer.removeChild(bullet);
      bullet.destroy();
      activeEntities.bullets.splice(i, 1);
    }
  }
  
  // Check powerup collisions
  if (!isPlayerDestroyed && !isInvulnerable) {
    for (let i = activeEntities.powerups.length - 1; i >= 0; i--) {
      const powerup = activeEntities.powerups[i];
      const dist = Math.hypot(powerup.x - playerX, powerup.y - playerY);
      
      if (dist < playerRadius + 20) { // Powerup radius ~20
        const type = powerup.userData.powerupType;
        
        // Remove powerup
        pixiContainer.removeChild(powerup);
        powerup.destroy();
        activeEntities.powerups.splice(i, 1);
        
        // Apply powerup effect
        if (type === 'powerup' && typeof setShieldActive !== 'undefined') {
          if (typeof planeHasShield !== 'undefined') planeHasShield = true;
          if (typeof planeShieldElem !== 'undefined') planeShieldElem.style.display = 'block';
          setShieldActive(true);
          if (typeof startShieldTimer !== 'undefined') startShieldTimer();
        } else if (type === 'heart' && typeof heartCount !== 'undefined' && typeof updateHeartDisplay !== 'undefined') {
          if (heartCount < 3) {
            heartCount++;
            updateHeartDisplay();
          }
        } else if (type === 'flare' && typeof flareCount !== 'undefined' && typeof updateFlareUI !== 'undefined') {
          if (flareCount < 3) {
            flareCount++;
            updateFlareUI();
          }
        } else if (type === 'upgrade' && typeof processUpgrade !== 'undefined') {
          processUpgrade();
        }
      }
    }
  }
  
  // Check wingman collisions with enemies
  for (let w = 0; w < activeEntities.wingmen.length; w++) {
    const wingman = activeEntities.wingmen[w];
    
    // Check vs missiles
    for (let i = activeEntities.missiles.length - 1; i >= 0; i--) {
      const missile = activeEntities.missiles[i];
      const dist = Math.hypot(missile.x - wingman.x, missile.y - wingman.y);
      
      if (dist < 20) {
        // Wingman hit by missile
        damagePixiWingman(wingman);
        createPixiExplosion(missile.x, missile.y, 0xffaa00);
        pixiContainer.removeChild(missile);
        missile.destroy();
        activeEntities.missiles.splice(i, 1);
        if (typeof currentMissiles !== 'undefined') currentMissiles--;
        break;
      }
    }
    
    // Check vs enemy planes
    for (let i = activeEntities.planes.length - 1; i >= 0; i--) {
      const plane = activeEntities.planes[i];
      const dist = Math.hypot(plane.x - wingman.x, plane.y - wingman.y);
      
      if (dist < 30) {
        // Both explode
        damagePixiWingman(wingman);
        createPixiExplosion(plane.x, plane.y, 0xff3300);
        pixiContainer.removeChild(plane);
        plane.destroy();
        activeEntities.planes.splice(i, 1);
        if (typeof currentPlanes !== 'undefined') currentPlanes--;
        break;
      }
    }
  }
  
  // Check missile collisions
  if (!isPlayerDestroyed) {
    for (let i = activeEntities.missiles.length - 1; i >= 0; i--) {
      const missile = activeEntities.missiles[i];
      const dist = Math.hypot(missile.x - playerX, missile.y - playerY);
      
      // Shield check
      if (typeof planeHasShield !== 'undefined' && planeHasShield && dist < shieldRadius) {
        // Hit shield
        createPixiExplosion(missile.x, missile.y, 0x00aaff);
        pixiContainer.removeChild(missile);
        missile.destroy();
        activeEntities.missiles.splice(i, 1);
        if (typeof currentMissiles !== 'undefined') currentMissiles--;
        continue;
      }
      
      // Direct hit check (not invulnerable and visible) - bigger collision radius
      if (!isInvulnerable && dist < playerRadius + 25) {
        // Player hit!
        createPixiExplosion(playerX, playerY, 0xff6600);
        createPixiExplosion(missile.x, missile.y, 0xffaa00);
        pixiContainer.removeChild(missile);
        missile.destroy();
        activeEntities.missiles.splice(i, 1);
        if (typeof currentMissiles !== 'undefined') currentMissiles--;
        
        // Trigger player damage
        if (typeof planeDestroyed !== 'undefined') {
          planeDestroyed = true;
          
          if (typeof airplane !== 'undefined') {
            airplane.style.visibility = 'hidden';
          }
          
          if (typeof heartCount !== 'undefined' && heartCount > 0) {
            heartCount--;
            if (typeof updateHeartDisplay !== 'undefined') updateHeartDisplay();
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            setTimeout(() => {
              if (typeof respawnPlayerPlane !== 'undefined') respawnPlayerPlane();
            }, 500);
          } else {
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            if (typeof endGame !== 'undefined') endGame();
          }
        }
      }
    }
  }
  
  // Check enemy plane collisions
  if (!isPlayerDestroyed) {
    for (let i = activeEntities.planes.length - 1; i >= 0; i--) {
      const plane = activeEntities.planes[i];
      const dist = Math.hypot(plane.x - playerX, plane.y - playerY);
      
      // Shield check
      if (typeof planeHasShield !== 'undefined' && planeHasShield && dist < shieldRadius + 30) {
        // Hit shield - destroy enemy plane
        createPixiExplosion(plane.x, plane.y, 0xff3300);
        pixiContainer.removeChild(plane);
        plane.destroy();
        activeEntities.planes.splice(i, 1);
        if (typeof currentPlanes !== 'undefined') currentPlanes--;
        if (typeof addScore !== 'undefined') addScore(25);
        continue;
      }
      
      // Direct collision (not invulnerable) - bigger collision radius
      if (!isInvulnerable && dist < playerRadius + 35) {
        // Both explode
        createPixiExplosion(plane.x, plane.y, 0xff3300);
        createPixiExplosion(playerX, playerY, 0xff6600);
        
        pixiContainer.removeChild(plane);
        plane.destroy();
        activeEntities.planes.splice(i, 1);
        if (typeof currentPlanes !== 'undefined') currentPlanes--;
        
        // Trigger player damage
        if (typeof planeDestroyed !== 'undefined') {
          planeDestroyed = true;
          
          if (typeof airplane !== 'undefined') {
            airplane.style.visibility = 'hidden';
          }
          
          if (typeof heartCount !== 'undefined' && heartCount > 0) {
            heartCount--;
            if (typeof updateHeartDisplay !== 'undefined') updateHeartDisplay();
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            setTimeout(() => {
              if (typeof respawnPlayerPlane !== 'undefined') respawnPlayerPlane();
            }, 500);
          } else {
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            if (typeof endGame !== 'undefined') endGame();
          }
        }
      }
    }
  }
}

// Main PixiJS game loop
function startPixiGameLoop() {
  if (!pixiApp) return;
  
  pixiApp.ticker.add(() => {
    if (!pixiEnabled) return;
    
    // Update all entities
    updatePixiMeteors();
    updatePixiMissiles();
    updatePixiPlanes();
    updatePixiBullets();
    updatePixiPowerups();
    updatePixiParticles();
    updatePixiWingmen();
    updatePixiEnemyFire();
    
    // Check collisions
    checkPixiCollisions();
  });
}

// Update missile positions and tracking
function updatePixiMissiles() {
  if (!pixiEnabled) return;
  
  const playerX = typeof airplaneX !== 'undefined' ? airplaneX : window.innerWidth / 2;
  const playerY = typeof airplaneY !== 'undefined' ? airplaneY : window.innerHeight / 2;
  
  for (let i = activeEntities.missiles.length - 1; i >= 0; i--) {
    const missile = activeEntities.missiles[i];
    if (!missile.userData) continue;
    
    // Update target if tracking
    if (missile.userData.tracking) {
      missile.userData.targetX = playerX;
      missile.userData.targetY = playerY;
      
      // Smooth rotation towards target
      const targetAngle = Math.atan2(missile.userData.targetY - missile.y, missile.userData.targetX - missile.x);
      let angleDiff = targetAngle - missile.rotation;
      
      // Normalize angle difference
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      
      missile.rotation += angleDiff * 0.05; // Smooth turn rate
    }
    
    // Move missile
    missile.x += Math.cos(missile.rotation) * missile.userData.speed;
    missile.y += Math.sin(missile.rotation) * missile.userData.speed;
    
    // Remove if off-screen
    if (missile.x < -100 || missile.x > window.innerWidth + 100 ||
        missile.y < -100 || missile.y > window.innerHeight + 100) {
      pixiContainer.removeChild(missile);
      missile.destroy();
      activeEntities.missiles.splice(i, 1);
      if (typeof currentMissiles !== 'undefined') currentMissiles--;
    }
  }
}

// Update enemy plane positions
function updatePixiPlanes() {
  if (!pixiEnabled) return;
  
  const playerX = typeof airplaneX !== 'undefined' ? airplaneX : window.innerWidth / 2;
  const playerY = typeof airplaneY !== 'undefined' ? airplaneY : window.innerHeight / 2;
  const now = Date.now();
  
  for (let i = activeEntities.planes.length - 1; i >= 0; i--) {
    const plane = activeEntities.planes[i];
    if (!plane.userData) continue;
    
    // Update target if tracking player
    if (plane.userData.tracking) {
      plane.userData.targetX = playerX;
      plane.userData.targetY = playerY;
      
      // Smooth rotation towards target
      const targetAngle = Math.atan2(plane.userData.targetY - plane.y, plane.userData.targetX - plane.x);
      let angleDiff = targetAngle - plane.rotation;
      
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      
      plane.rotation += angleDiff * 0.03;
    }
    
    // Move plane
    plane.x += Math.cos(plane.rotation) * plane.userData.speed;
    plane.y += Math.sin(plane.rotation) * plane.userData.speed;
    
    // Fire particles (Level 2+)
    if (typeof currentLevel !== 'undefined' && currentLevel >= 2) {
      if (now - plane.userData.lastFireTime >= plane.userData.fireInterval) {
        createEnemyFireFromPlane(plane);
        plane.userData.lastFireTime = now;
      }
    }
    
    // Remove if off-screen
    if (plane.x < -100 || plane.x > window.innerWidth + 100 ||
        plane.y < -100 || plane.y > window.innerHeight + 100) {
      pixiContainer.removeChild(plane);
      plane.destroy();
      activeEntities.planes.splice(i, 1);
      if (typeof currentPlanes !== 'undefined') currentPlanes--;
    }
  }
}

// Create enemy fire particle from plane
function createEnemyFireFromPlane(plane) {
  if (!pixiEnabled || !plane || !plane.userData) return;
  
  const fireParticle = new PIXI.Graphics();
  fireParticle.beginFill(0xff4500);
  fireParticle.drawCircle(0, 0, 4);
  fireParticle.endFill();
  
  fireParticle.x = plane.x;
  fireParticle.y = plane.y;
  fireParticle.rotation = plane.rotation;
  
  // Random speed but faster than enemy plane
  const speed = 2.0 + Math.random() * 1.5;
  
  fireParticle.userData = {
    type: 'enemyFire',
    speed: speed,
    startTime: Date.now(),
    lifetime: 3000,
    vx: Math.cos(plane.rotation) * speed,
    vy: Math.sin(plane.rotation) * speed
  };
  
  pixiContainer.addChild(fireParticle);
  activeEntities.enemyFire.push(fireParticle);
  
  return fireParticle;
}

// Update enemy fire particles
function updatePixiEnemyFire() {
  if (!pixiEnabled) return;
  
  const now = Date.now();
  const playerX = activeEntities.player ? activeEntities.player.x : -1000;
  const playerY = activeEntities.player ? activeEntities.player.y : -1000;
  const playerRadius = 20;
  
  const isInvulnerable = typeof airplane !== 'undefined' && 
    (airplane.classList.contains('blinking') || airplane.style.visibility === 'hidden');
  const isPlayerDestroyed = typeof planeDestroyed !== 'undefined' && planeDestroyed;
  
  for (let i = activeEntities.enemyFire.length - 1; i >= 0; i--) {
    const fire = activeEntities.enemyFire[i];
    if (!fire.userData) continue;
    
    const elapsed = now - fire.userData.startTime;
    
    // Remove if lifetime expired
    if (elapsed > fire.userData.lifetime) {
      pixiContainer.removeChild(fire);
      fire.destroy();
      activeEntities.enemyFire.splice(i, 1);
      continue;
    }
    
    // Move
    fire.x += fire.userData.vx;
    fire.y += fire.userData.vy;
    
    // Fade out
    fire.alpha = 1 - (elapsed / fire.userData.lifetime);
    
    // Check collision with hilal shield first (upgrade system)
    // Note: This is a simplified check - full shield check is in upgrade_system.js
    const hasHilalShield = typeof shieldUpgradeLevel !== 'undefined' && shieldUpgradeLevel > 0;
    
    if (hasHilalShield) {
      // Check if fire is in front of player (within shield arc)
      const dx = fire.x - playerX;
      const dy = fire.y - playerY;
      const distToPlayer = Math.hypot(dx, dy);
      
      if (distToPlayer < 50) { // Shield range
        const angleToFire = Math.atan2(dy, dx);
        const playerAngle = activeEntities.player ? Math.atan2(
          (typeof targetY !== 'undefined' ? targetY : window.innerHeight / 2) - playerY,
          (typeof targetX !== 'undefined' ? targetX : window.innerWidth / 2) - playerX
        ) : 0;
        
        let angleDiff = angleToFire - playerAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        
        // Shield covers front 120-degree arc
        if (Math.abs(angleDiff) < Math.PI / 3) {
          // Hit shield!
          createPixiExplosion(fire.x, fire.y, 0xaa00ff);
          pixiContainer.removeChild(fire);
          fire.destroy();
          activeEntities.enemyFire.splice(i, 1);
          continue;
        }
      }
    }
    
    // Check collision with player
    if (!isPlayerDestroyed && !isInvulnerable) {
      const dist = Math.hypot(fire.x - playerX, fire.y - playerY);
      
      if (dist < playerRadius + 15) {
        // Hit player!
        createPixiExplosion(fire.x, fire.y, 0xff6600);
        pixiContainer.removeChild(fire);
        fire.destroy();
        activeEntities.enemyFire.splice(i, 1);
        
        // Trigger player damage
        if (typeof planeDestroyed !== 'undefined') {
          planeDestroyed = true;
          
          if (typeof airplane !== 'undefined') {
            airplane.style.visibility = 'hidden';
          }
          
          if (typeof heartCount !== 'undefined' && heartCount > 0) {
            heartCount--;
            if (typeof updateHeartDisplay !== 'undefined') updateHeartDisplay();
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            setTimeout(() => {
              if (typeof respawnPlayerPlane !== 'undefined') respawnPlayerPlane();
            }, 500);
          } else {
            if (typeof destroyAllWingmen !== 'undefined') destroyAllWingmen();
            if (typeof endGame !== 'undefined') endGame();
          }
        }
      }
    }
    
    // Remove if off-screen
    if (fire.x < -100 || fire.x > window.innerWidth + 100 ||
        fire.y < -100 || fire.y > window.innerHeight + 100) {
      pixiContainer.removeChild(fire);
      fire.destroy();
      activeEntities.enemyFire.splice(i, 1);
    }
  }
}

// Update player bullets
function updatePixiBullets() {
  if (!pixiEnabled) return;
  
  for (let i = activeEntities.bullets.length - 1; i >= 0; i--) {
    const bullet = activeEntities.bullets[i];
    if (!bullet.userData) continue;
    
    // Tracking logic if applicable (gentle homing)
    if (bullet.userData.tracking && bullet.userData.type === 'playerBullet') {
      const target = findNearestPixiEnemyAhead(bullet.x, bullet.y, bullet.rotation);
      if (target) {
        const targetAngle = Math.atan2(target.y - bullet.y, target.x - bullet.x);
        let angleDiff = targetAngle - bullet.rotation;
        
        // Normalize angle difference
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        
        // Gentle turn rate (0.02 radians ~= 1.15 degrees per frame)
        const turnRate = 0.02;
        if (Math.abs(angleDiff) > turnRate) {
          bullet.rotation += Math.sign(angleDiff) * turnRate;
        }
      }
    }
    
    // Move bullet
    bullet.x += Math.cos(bullet.rotation) * bullet.userData.speed;
    bullet.y += Math.sin(bullet.rotation) * bullet.userData.speed;
    
    // Remove if off-screen
    if (bullet.x < -50 || bullet.x > window.innerWidth + 50 ||
        bullet.y < -50 || bullet.y > window.innerHeight + 50) {
      pixiContainer.removeChild(bullet);
      bullet.destroy();
      activeEntities.bullets.splice(i, 1);
    }
  }
}

// Find nearest enemy ahead for bullet tracking
function findNearestPixiEnemyAhead(bulletX, bulletY, bulletAngle) {
  const rangeMin = 50;
  const rangeMax = 300;
  const coneAngle = Math.PI / 3; // 60 degrees
  
  let nearest = null;
  let nearestDist = Infinity;
  
  // Check missiles
  for (const missile of activeEntities.missiles) {
    const dx = missile.x - bulletX;
    const dy = missile.y - bulletY;
    const dist = Math.hypot(dx, dy);
    
    if (dist >= rangeMin && dist <= rangeMax) {
      const angleToEnemy = Math.atan2(dy, dx);
      let angleDiff = angleToEnemy - bulletAngle;
      
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      
      if (Math.abs(angleDiff) <= coneAngle && dist < nearestDist) {
        nearestDist = dist;
        nearest = missile;
      }
    }
  }
  
  // Check planes
  for (const plane of activeEntities.planes) {
    const dx = plane.x - bulletX;
    const dy = plane.y - bulletY;
    const dist = Math.hypot(dx, dy);
    
    if (dist >= rangeMin && dist <= rangeMax) {
      const angleToEnemy = Math.atan2(dy, dx);
      let angleDiff = angleToEnemy - bulletAngle;
      
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      
      if (Math.abs(angleDiff) <= coneAngle && dist < nearestDist) {
        nearestDist = dist;
        nearest = plane;
      }
    }
  }
  
  return nearest;
}

// Update powerup animations and movement
function updatePixiPowerups() {
  if (!pixiEnabled) return;
  
  const now = Date.now();
  
  for (let i = activeEntities.powerups.length - 1; i >= 0; i--) {
    const powerup = activeEntities.powerups[i];
    if (!powerup.userData) continue;
    
    const elapsed = now - powerup.userData.startTime;
    const progress = Math.min(elapsed / powerup.userData.duration, 1);
    
    // Move powerup
    powerup.x = powerup.userData.startX + (powerup.userData.endX - powerup.userData.startX) * progress;
    powerup.y = powerup.userData.startY + (powerup.userData.endY - powerup.userData.startY) * progress;
    
    // Heartbeat pulse animation
    const pulse = Math.sin(elapsed / 300 + powerup.userData.pulseOffset) * 0.15 + 1;
    const baseScale = powerup.userData.baseScale || 0.08;
    powerup.scale.set(baseScale * pulse);
    
    // Remove if animation complete
    if (progress >= 1) {
      pixiContainer.removeChild(powerup);
      powerup.destroy();
      activeEntities.powerups.splice(i, 1);
    }
  }
}

// Update particle effects
function updatePixiParticles() {
  if (!pixiEnabled) return;
  
  const now = Date.now();
  
  for (let i = activeEntities.particles.length - 1; i >= 0; i--) {
    const particle = activeEntities.particles[i];
    if (!particle.userData) continue;
    
    const elapsed = now - particle.userData.startTime;
    
    if (elapsed > particle.userData.lifetime) {
      pixiContainer.removeChild(particle);
      particle.destroy();
      activeEntities.particles.splice(i, 1);
      continue;
    }
    
    // Update particle position
    particle.x += particle.userData.vx;
    particle.y += particle.userData.vy;
    
    // Fade out
    particle.alpha = 1 - (elapsed / particle.userData.lifetime);
  }
}
