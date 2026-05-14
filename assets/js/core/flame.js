function createFlameParticle(baseX, baseY, angleDeg) {
  const offsetDist = 22;
  const offsetRad = angleDeg * Math.PI / 180;
  const x = baseX - offsetDist * Math.cos(offsetRad);
  const y = baseY - offsetDist * Math.sin(offsetRad);

  const flame = document.createElement('div');
  flame.style.position = 'fixed';
  flame.style.width = '6px';
  flame.style.height = '6px';
  
  // Rastgele gri veya mor duman
  const isPurple = Math.random() > 0.5;
  if (isPurple) {
    flame.style.background = 'radial-gradient(circle, rgba(160, 120, 180, 0.4) 0%, rgba(130, 90, 150, 0.2) 50%, rgba(100, 70, 120, 0) 100%)';
    flame.style.boxShadow = '0 0 4px rgba(140, 100, 160, 0.3)';
  } else {
    flame.style.background = 'radial-gradient(circle, rgba(120, 120, 120, 0.4) 0%, rgba(90, 90, 90, 0.2) 50%, rgba(70, 70, 70, 0) 100%)';
    flame.style.boxShadow = '0 0 4px rgba(100, 100, 100, 0.3)';
  }
  
  flame.style.zIndex = '9999';
  flame.style.pointerEvents = 'none';
  flame.style.opacity = '0.6';
  flame.style.borderRadius = '50%';
  flame.style.left = x + 'px';
  flame.style.top = y + 'px';
  flame.style.transform = `translate3d(-50%, -50%, 0)`;
  flame.style.willChange = 'transform, opacity';

  document.body.appendChild(flame);

  let startTime = null;
  // Shorter duration in website mode for less particles on screen
  const totalDuration = (typeof isGameMode !== 'undefined' && isGameMode) ? 800 : 600;

  function smoothFade(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = elapsed / totalDuration;

    if (progress >= 1) {
      flame.remove();
      return;
    }

    const easeProgress = 1 - Math.pow(1 - progress, 3);
    
    flame.style.opacity = (1 - easeProgress).toString();

    const rad = (angleDeg + 180) * Math.PI / 180;
    const drift = 30 * easeProgress;
    const spread = (Math.sin(progress * Math.PI) * 8);
    const driftX = drift * Math.cos(rad) + (Math.random() - 0.5) * spread;
    const driftY = drift * Math.sin(rad) + (Math.random() - 0.5) * spread;
    
    const scale = 1 - progress * 0.5;
    const blur = progress * 2;
    
    flame.style.transform = `translate3d(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px), 0) scale(${scale})`;
    flame.style.filter = `blur(${blur}px)`;

    requestAnimationFrame(smoothFade);
  }
  requestAnimationFrame(smoothFade);
}

// Wing trail system - optimized with reusable SVG elements
const leftWingTrail = [];
const rightWingTrail = [];
const MAX_TRAIL_LENGTH = 12; // Reduced from 15 for better performance on low-end devices
let leftSvg = null;
let rightSvg = null;
let leftPath = null;
let rightPath = null;
let leftGradient = null;
let rightGradient = null;

function initTrailSVG() {
  // Create reusable SVG elements once
  leftSvg = createTrailSVG('left-wing-trail');
  rightSvg = createTrailSVG('right-wing-trail');
  leftPath = leftSvg.querySelector('path');
  rightPath = rightSvg.querySelector('path');
  leftGradient = leftSvg.querySelector('linearGradient');
  rightGradient = rightSvg.querySelector('linearGradient');
}

function createTrailSVG(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = id;
  svg.style.position = 'fixed';
  svg.style.top = '0';
  svg.style.left = '0';
  svg.style.width = '100%';
  svg.style.height = '100%';
  svg.style.pointerEvents = 'none';
  svg.style.zIndex = '9998';
  
  // GPU acceleration for smooth rendering
  svg.style.transform = 'translateZ(0)';
  svg.style.willChange = 'contents';
  
  const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
  gradient.id = `trail-gradient-${id}`;
  gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
  
  const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', 'rgba(180, 150, 220, 0)');
  
  const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop2.setAttribute('offset', '100%');
  stop2.setAttribute('stop-color', 'rgba(180, 150, 220, 0.5)');
  
  gradient.appendChild(stop1);
  gradient.appendChild(stop2);
  
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', `url(#trail-gradient-${id})`);
  
  // Shape rendering optimization
  path.setAttribute('shape-rendering', 'geometricPrecision');
  
  svg.appendChild(gradient);
  svg.appendChild(path);
  document.body.appendChild(svg);
  
  return svg;
}

function updateWingTrails(baseX, baseY, angleDeg, isMoving) {
  if (!isMoving) return;
  
  const angleRad = angleDeg * Math.PI / 180;
  const perpLeftRad = angleRad + Math.PI / 2;
  const perpRightRad = angleRad - Math.PI / 2;
  const wingDist = 18;
  
  const leftWingX = baseX + wingDist * Math.cos(perpLeftRad);
  const leftWingY = baseY + wingDist * Math.sin(perpLeftRad);
  const rightWingX = baseX + wingDist * Math.cos(perpRightRad);
  const rightWingY = baseY + wingDist * Math.sin(perpRightRad);
  
  leftWingTrail.push({ x: leftWingX, y: leftWingY, age: 0 });
  rightWingTrail.push({ x: rightWingX, y: rightWingY, age: 0 });
  
  // Use shorter trail in website mode for better performance
  const maxLength = (typeof isGameMode !== 'undefined' && isGameMode) ? MAX_TRAIL_LENGTH : 6;
  
  if (leftWingTrail.length > maxLength) leftWingTrail.shift();
  if (rightWingTrail.length > maxLength) rightWingTrail.shift();
}

function drawWingTrails() {
  if (!leftSvg) initTrailSVG();
  
  updateSingleTrail(leftWingTrail, leftPath, leftGradient);
  updateSingleTrail(rightWingTrail, rightPath, rightGradient);
  
  leftWingTrail.forEach(point => point.age++);
  rightWingTrail.forEach(point => point.age++);
  
  while (leftWingTrail.length > 0 && leftWingTrail[0].age > MAX_TRAIL_LENGTH) {
    leftWingTrail.shift();
  }
  while (rightWingTrail.length > 0 && rightWingTrail[0].age > MAX_TRAIL_LENGTH) {
    rightWingTrail.shift();
  }
}

function updateSingleTrail(trail, path, gradient) {
  if (trail.length < 2) {
    path.setAttribute('d', '');
    return;
  }
  
  // Round coordinates to reduce path complexity and improve rendering
  let pathData = `M ${Math.round(trail[0].x)} ${Math.round(trail[0].y)}`;
  for (let i = 1; i < trail.length; i++) {
    pathData += ` L ${Math.round(trail[i].x)} ${Math.round(trail[i].y)}`;
  }
  
  path.setAttribute('d', pathData);
  
  // Round gradient coordinates too
  gradient.setAttribute('x1', Math.round(trail[0].x));
  gradient.setAttribute('y1', Math.round(trail[0].y));
  gradient.setAttribute('x2', Math.round(trail[trail.length - 1].x));
  gradient.setAttribute('y2', Math.round(trail[trail.length - 1].y));
}

// Run at 20 FPS (50ms) - optimized with rounded coordinates for smooth rendering
setInterval(drawWingTrails, 50);