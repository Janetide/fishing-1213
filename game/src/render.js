// Lantern Bay — the renderer: everything the player sees, drawn on one
// canvas. Sky and water carry the time of day; the HUD stays at the top and
// the right, out of the water; the fight reads in the line and the meter.

import { DAY_LENGTH, GEAR, ROD_TIP, SPOTS, VIEW, WATER_Y } from './config.js';
import { dayWorth, lineEnd, phaseOfDay } from './world.js';
import { clamp, lerp } from './random.js';

const HUD_H = 54;

function skyColors(world) {
  const phase = phaseOfDay(world.dayTime);
  return { top: phase.skyTop, bottom: phase.skyBottom, sun: phase.sun };
}

function drawSky(ctx, world) {
  const { top, bottom, sun } = skyColors(world);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, WATER_Y);
  // Sun or moon riding the arc of the day.
  const sunX = 180 + sun * 920;
  const sunY = 300 - Math.sin(sun * Math.PI) * 190;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = world.dayTime < 135 ? '#fff3c4' : '#f7ead0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((world.time * 6 + i * 330) % (VIEW.width + 260)) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far shore: low hills and a line of trees.
  ctx.fillStyle = '#4a6b4f';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.006 + 2) * 22);
  }
  ctx.lineTo(VIEW.width, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33503a';
  for (let x = 30; x < VIEW.width; x += 57) {
    const h = 26 + ((x * 7) % 23);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 40);
    ctx.lineTo(x + 12, WATER_Y - 40 - h);
    ctx.lineTo(x + 24, WATER_Y - 40);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, world) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  g.addColorStop(0, '#3d8ab5');
  g.addColorStop(0.35, '#2a6d96');
  g.addColorStop(1, '#123a5c');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW.width, VIEW.height - WATER_Y);
  // The Deep Hole: a dark patch on the right, where the big fish live.
  ctx.fillStyle = 'rgba(8, 28, 52, 0.55)';
  ctx.beginPath();
  ctx.ellipse(1075, 560, 165, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  // Reed Bed on the left: stalks rising out of the shallows.
  ctx.strokeStyle = '#3f7a44';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i += 1) {
    const x = 285 + i * 26;
    const sway = Math.sin(world.time * 0.9 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 30);
    ctx.quadraticCurveTo(x + sway, WATER_Y - 40, x + sway * 2, WATER_Y - 78 - (i % 3) * 12);
    ctx.stroke();
  }
  // Moving wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const y = WATER_Y + 34 + row * 56;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.4 + row * 2.1) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sunlight sparkles.
  ctx.fillStyle = 'rgba(255, 240, 180, 0.35)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + world.time * 12) % VIEW.width;
    const y = WATER_Y + 16 + ((i * 97) % 260);
    const s = 2 + ((i * 13) % 4);
    ctx.fillRect(x, y, s * 3, 1.5);
  }
}

function drawFishShape(ctx, x, y, size, color, belly, dir, jumping) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (jumping) ctx.rotate(-0.35);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.8, size * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.8, 0);
  ctx.lineTo(-size * 1.45, -size * 0.5);
  ctx.lineTo(-size * 1.45, size * 0.5);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(size * 0.55, -size * 0.1, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSwimmers(ctx, world) {
  for (const fish of world.swimmers) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    const dir = Math.sin(fish.swimPhase) >= 0 ? 1 : -1;
    drawFishShape(ctx, fish.x, fish.y, fish.size * 0.8, '#22405c', '#2e5a78', dir, false);
    ctx.restore();
  }
}

function drawPierAndAngler(ctx, world) {
  // Wooden pier from the left edge.
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(0, WATER_Y - 6, 240, 16);
  ctx.fillStyle = '#6d4f30';
  for (let x = 8; x < 240; x += 34) ctx.fillRect(x, WATER_Y - 6, 3, 16);
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(30, WATER_Y + 10, 12, 90);
  ctx.fillRect(190, WATER_Y + 10, 12, 90);
  // The angler: hat, coat, and a rod that follows the aim.
  const ax = 150;
  const ay = WATER_Y - 6;
  ctx.fillStyle = '#3b3f4a';
  ctx.beginPath();
  ctx.ellipse(ax, ay - 52, 15, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(ax, ay - 88, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.ellipse(ax, ay - 96, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax - 9, ay - 112, 18, 12);
  // Rod from the angler's hands toward the aim (or the bobber).
  const tip = ROD_TIP;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 58);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
}

function drawLine(ctx, world) {
  const end = lineEnd(world);
  if (!end) return;
  const tip = ROD_TIP;
  const fighting = end.hooked;
  const midX = (tip.x + end.x) / 2;
  const midY = Math.min(tip.y, end.y) - (fighting ? 26 : 60);
  // A taut line sags less; a slack line sags more.
  const sag = fighting ? 10 + (100 - world.tension) * 0.35 : 46;
  ctx.strokeStyle = fighting ? (world.tension > 80 ? '#ff5a3c' : '#f2ead8') : 'rgba(242, 234, 216, 0.85)';
  ctx.lineWidth = fighting ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY + sag, end.x, end.y);
  ctx.stroke();
  if (fighting && world.fish) {
    const fish = world.fish;
    const dir = fish.runDir;
    drawFishShape(ctx, fish.x, fish.y, fish.size, fish.species.color, fish.species.belly, dir, fish.mood === 'jump');
    // Splash ring while it jumps.
    if (fish.mood === 'jump') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(fish.x, WATER_Y + 6, 34, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawBobber(ctx, world) {
  const bobber = world.bobber;
  if (!bobber.inWater || world.phase === 'fight') return;
  const tug = world.phase === 'bite';
  const dip = tug ? 10 + Math.sin(world.time * 22) * 6 : Math.sin(world.time * 2) * 2;
  const y = bobber.y + dip;
  // Ripple rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  const r = 10 + (1 - bobber.ripple) * 26;
  if (bobber.ripple > 0) {
    ctx.beginPath();
    ctx.ellipse(bobber.x, bobber.y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The bobber: red top, white bottom.
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(bobber.x, y - 4, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath();
  ctx.arc(bobber.x, y - 4, 8, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#7a1f16';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bobber.x, y - 4, 8, 0, Math.PI * 2);
  ctx.stroke();
  if (tug) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STRIKE!  —  click or Space', bobber.x, y - 44);
  }
}

function drawCastAim(ctx, world) {
  if (world.phase !== 'aim' || world.shopOpen) return;
  // Dotted arc from the rod tip to the aim point.
  const tip = ROD_TIP;
  const dx = world.aimX - tip.x;
  const dy = world.aimY - tip.y;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 1; i <= 12; i += 1) {
    const k = i / 12;
    const x = tip.x + dx * k;
    const y = tip.y + dy * k - 120 * Math.sin(k * Math.PI) * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spot label under the aim.
  const spot = SPOTS.find((s) => world.aimX >= s.x0 && world.aimX < s.x1);
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 30, 44, 0.85)';
  const label = spot ? `${spot.name} — ${spot.note}` : 'Out of range';
  const w = ctx.measureText(label).width + 20;
  ctx.fillRect(world.aimX - w / 2, world.aimY + 16, w, 26);
  ctx.fillStyle = '#fff';
  ctx.fillText(label, world.aimX, world.aimY + 34);
}

function drawSplash(ctx, world) {
  if (world.splash.t <= 0) return;
  const { x, y, big } = world.splash;
  const k = 1 - world.splash.t / (big ? 0.9 : 0.5);
  ctx.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.7})`;
  ctx.lineWidth = big ? 4 : 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 12 + k * (big ? 46 : 22), 5 + k * (big ? 16 : 8), 0, 0, Math.PI * 2);
  ctx.stroke();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16, 26, 40, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawHud(ctx, world) {
  panel(ctx, 12, 8, VIEW.width - 24, HUD_H - 12, 0.78);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`🪙 ${world.coins} coins`, 28, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  const phase = phaseOfDay(world.dayTime);
  const clock = `${phase.name}  ${Math.floor(world.dayTime)}s / ${DAY_LENGTH}s`;
  ctx.fillText(clock, 220, 30);
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(430, 22, 180, 12);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(430, 22, 180 * clamp(world.dayTime / DAY_LENGTH, 0, 1), 12);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`🎣 Caught: ${world.catches.length}`, 640, 30);
  ctx.fillStyle = '#9fe8a8';
  ctx.fillText(`Day's worth: ${dayWorth(world)} coins`, 800, 30);
  ctx.fillStyle = '#cdd8e4';
  ctx.font = '16px sans-serif';
  ctx.fillText('B: shop   R: new day', 1060, 30);
  // Message line under the bar.
  if (world.messageTime > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = 'rgba(16, 26, 40, 0.8)';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillRect(VIEW.width / 2 - w / 2, HUD_H + 6, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(world.message, VIEW.width / 2, HUD_H + 22);
  }
}

function drawCatchLog(ctx, world) {
  const x = VIEW.width - 268;
  const y = 96;
  const h = 30 + Math.max(world.catches.length, 1) * 24 + 30;
  panel(ctx, x, y, 252, Math.min(h, 330));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText("Today's creel", x + 14, y + 20);
  ctx.fillStyle = '#e8eef4';
  ctx.font = '15px sans-serif';
  if (world.catches.length === 0) {
    ctx.fillStyle = '#9fb2c4';
    ctx.fillText('Nothing yet — cast a line.', x + 14, y + 48);
  } else {
    world.catches.slice(-9).forEach((c, i) => {
      ctx.fillStyle = c.color;
      ctx.fillRect(x + 14, y + 40 + i * 24 - 5, 10, 10);
      ctx.fillStyle = '#e8eef4';
      ctx.fillText(`${c.species} ${c.weightKg}kg — ${c.value}c`, x + 30, y + 40 + i * 24);
    });
  }
  ctx.fillStyle = '#9fe8a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Total: ${dayWorth(world)} coins`, x + 14, y + Math.min(h, 330) - 12);
}

function drawTension(ctx, world) {
  if (world.phase !== 'fight' || !world.fish) return;
  const fish = world.fish;
  const x = 48;
  const y = 150;
  const h = 300;
  const w = 26;
  panel(ctx, x - 24, y - 44, 150, h + 92);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LINE', x + w / 2, y - 24);
  // Meter body.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  const t = clamp(world.tension, 0, 100) / 100;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#58c96b');
  grad.addColorStop(0.6, '#ffc93c');
  grad.addColorStop(1, '#ff4d2e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + h * (1 - t), w, h * t);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + h * 0.2);
  ctx.lineTo(x + w + 6, y + h * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SNAP', x + w / 2, y + h * 0.2 - 10);
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('hold to reel', x - 40, y + h + 22);
  ctx.fillText('release to ease', x - 40, y + h + 42);
  // Distance to the fish.
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${fish.species.name} — ${Math.round(fish.distance)}m away`, x, y + h + 66);
  ctx.fillStyle = '#cdd8e4';
  ctx.font = '15px sans-serif';
  const mood = fish.mood === 'run' ? 'It is RUNNING — ease off!' : fish.mood === 'dive' ? 'It dives deep — hold steady!' : fish.mood === 'jump' ? 'It leaps! Slack for a beat!' : 'Steady… reel now.';
  ctx.fillText(mood, x, y + h + 88);
}

function drawLandedCard(ctx, world) {
  const c = world.landed;
  if (!c) return;
  const w = 420;
  const h = 190;
  const x = (VIEW.width - w) / 2;
  const y = 170;
  panel(ctx, x, y, w, h, 0.92);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('CAUGHT!', VIEW.width / 2, y + 44);
  drawFishShape(ctx, VIEW.width / 2, y + 96, 34 + c.weightKg * 4, c.color, '#f7e3b0', 1, false);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${c.species} — ${c.weightKg} kg`, VIEW.width / 2, y + 152);
  ctx.fillStyle = '#9fe8a8';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Worth ${c.value} coins  •  ${c.spot}, ${c.phase}`, VIEW.width / 2, y + 178);
}

function drawShop(ctx, world) {
  if (!world.shopOpen) return;
  const w = 760;
  const h = 470;
  const x = (VIEW.width - w) / 2;
  const y = 110;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Lantern Bay Tackle Shop', x + 24, y + 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`Your coins: ${world.coins}`, x + 24, y + 70);
  ctx.fillStyle = '#9fe8a8';
  ctx.fillText(`Sell the creel (${dayWorth(world)} coins) — press S`, x + 380, y + 70);
  const tabs = ['rod', 'line', 'bait'];
  tabs.forEach((tab, i) => {
    const tx = x + 24 + i * 130;
    ctx.fillStyle = world.shopTab === tab ? '#ffd76a' : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(tx, y + 88, 118, 34, 8);
    ctx.fill();
    ctx.fillStyle = world.shopTab === tab ? '#18222e' : '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tab.toUpperCase(), tx + 59, y + 110);
  });
  ctx.textAlign = 'left';
  const rows = GEAR[world.shopTab];
  rows.forEach((item, i) => {
    const ry = y + 150 + i * 84;
    const owned = i < world.gear[world.shopTab];
    const current = i === world.gear[world.shopTab];
    const next = i === world.gear[world.shopTab] + 1;
    ctx.fillStyle = current ? 'rgba(255, 215, 106, 0.16)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x + 24, ry, w - 48, 70, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(item.name, x + 40, ry + 28);
    ctx.fillStyle = '#cdd8e4';
    ctx.font = '15px sans-serif';
    ctx.fillText(item.note, x + 40, ry + 52);
    ctx.textAlign = 'right';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = owned ? '#9fe8a8' : current ? '#ffd76a' : '#fff';
    ctx.fillText(owned ? 'OWNED' : current ? 'EQUIPPED' : next ? `${item.price} coins — press ${i + 1}` : `${item.price} coins`, x + w - 40, ry + 30);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9fb2c4';
  ctx.font = '15px sans-serif';
  ctx.fillText('Click a tab, or press 1 / 2 / 3 to buy the next shelf. B closes the shop.', x + 24, y + h - 18);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 18, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('LANTERN BAY', VIEW.width / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '24px sans-serif';
  ctx.fillText('A day of fishing, from dawn to dusk.', VIEW.width / 2, 296);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#d7e2ec';
  ctx.fillText('Click the water to cast. Wait for the strong tug — then STRIKE.', VIEW.width / 2, 350);
  ctx.fillText('Hold to reel, let go to ease the line. Too much tension snaps it.', VIEW.width / 2, 380);
  ctx.fillText('Different spots and times bite different fish. Sell your catch at the shop (B).', VIEW.width / 2, 410);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Click or press Space to start the day', VIEW.width / 2, 470);
}

function drawDayOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 18, 32, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = 330;
  const x = (VIEW.width - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('The day is done', VIEW.width / 2, y + 52);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Fish caught: ${world.stats.landed}   •   Lost: ${world.stats.lost}   •   Lines snapped: ${world.stats.snapped}`, VIEW.width / 2, y + 100);
  ctx.fillText(`Sold for ${world.soldTotal} coins  •  Still in the creel: ${dayWorth(world)} coins`, VIEW.width / 2, y + 134);
  if (world.bestCatch) {
    ctx.fillStyle = '#9fe8a8';
    ctx.fillText(`Best catch: ${world.bestCatch.species}, ${world.bestCatch.weightKg} kg — ${world.bestCatch.value} coins`, VIEW.width / 2, y + 168);
  }
  ctx.fillStyle = '#d7e2ec';
  ctx.font = '18px sans-serif';
  ctx.fillText('The lake keeps its secrets till tomorrow.', VIEW.width / 2, y + 214);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R — or click — for a new day', VIEW.width / 2, y + 262);
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world);
  drawWater(ctx, world);
  drawSwimmers(ctx, world);
  drawPierAndAngler(ctx, world);
  drawLine(ctx, world);
  drawBobber(ctx, world);
  drawSplash(ctx, world);
  drawCastAim(ctx, world);
  drawHud(ctx, world);
  if (world.phase !== 'title' && world.phase !== 'dayover') drawCatchLog(ctx, world);
  drawTension(ctx, world);
  drawLandedCard(ctx, world);
  drawShop(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'dayover') drawDayOver(ctx, world);
}
