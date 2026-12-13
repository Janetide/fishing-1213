// Lantern Bay — input: mouse and keyboard, mapped to the world's verbs.
// Click / Space is the one big button: start, cast, strike. Holding it reels.
// B opens the shop, S sells, 1-3 buy gear, R starts a new day.

import { GEAR } from './config.js';
import { aimSpot, buyGear, press, sellCatch, toggleShop } from './world.js';

export function attachInput(canvas, world, audio) {
  let mouseDown = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    world.aimX = point.x;
    world.aimY = point.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    mouseDown = true;
    const point = canvasPoint(event);
    world.aimX = point.x;
    world.aimY = point.y;
    if (world.shopOpen) {
      handleShopClick(world, point);
      return;
    }
    audio.unlock();
    press(world);
  });

  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      mouseDown = true;
      audio.unlock();
      press(world);
    } else if (key === 'b') {
      toggleShop(world);
    } else if (key === 's' && world.shopOpen) {
      sellCatch(world);
    } else if (key === 'r') {
      if (world.phase === 'dayover') press(world);
    } else if (['1', '2', '3'].includes(key) && world.shopOpen) {
      const tabs = ['rod', 'line', 'bait'];
      const kind = world.shopTab;
      const rows = GEAR[kind];
      const index = world.gear[kind] + 1;
      if (Number(key) === index && index < rows.length) buyGear(world, kind, index);
    } else if (key === 'tab' && world.shopOpen) {
      event.preventDefault();
      const tabs = ['rod', 'line', 'bait'];
      world.shopTab = tabs[(tabs.indexOf(world.shopTab) + 1) % tabs.length];
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') mouseDown = false;
  });

  return {
    isReeling() {
      return mouseDown;
    },
  };
}

function handleShopClick(world, point) {
  // Tabs along the top of the shop panel.
  const panelX = (1280 - 760) / 2;
  const panelY = 110;
  if (point.y >= panelY + 88 && point.y <= panelY + 122) {
    const tabs = ['rod', 'line', 'bait'];
    for (let i = 0; i < 3; i += 1) {
      if (point.x >= panelX + 24 + i * 130 && point.x <= panelX + 24 + i * 130 + 118) {
        world.shopTab = tabs[i];
        return;
      }
    }
  }
  // Sell button line.
  if (point.y >= panelY + 56 && point.y <= panelY + 84 && point.x >= panelX + 380) {
    sellCatch(world);
    return;
  }
  // Gear rows: click the next shelf to buy it.
  const rows = GEAR[world.shopTab];
  for (let i = 0; i < rows.length; i += 1) {
    const ry = panelY + 150 + i * 84;
    if (point.y >= ry && point.y <= ry + 70 && i === world.gear[world.shopTab] + 1) {
      buyGear(world, world.shopTab, i);
      return;
    }
  }
  // Clicking outside the panel closes the shop.
  if (point.x < panelX || point.x > panelX + 760 || point.y < panelY || point.y > panelY + 470) {
    world.shopOpen = false;
  }
}

export { aimSpot };
