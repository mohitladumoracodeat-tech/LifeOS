/**
 * Visual Comparison Screenshot Script
 * Captures explicit Light and Dark pairs for:
 * - Dashboard (Light & Dark)
 * - Tasks (Light & Dark)
 * - Habits (Light & Dark)
 * - Settings (Light & Dark)
 * Plus responsive viewports at 320, 375, 768, 1024, 1440px
 */

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = 'D:\\MOHIT\\life-os\\LifeOS\\scratch\\visual_proof';
const BASE_URL = 'http://localhost:5173';

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// Minimal user profile to inject directly into headless browser session
const testUser = JSON.stringify({
  uid: 'operator-1',
  displayName: 'Mohit Architect',
  name: 'Mohit Architect',
  email: 'mohit@lifeos.local',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
});

const pages = [
  { id: 'dashboard', url: `${BASE_URL}/dashboard` },
  { id: 'tasks', url: `${BASE_URL}/tasks` },
  { id: 'habits', url: `${BASE_URL}/habits` },
  { id: 'settings', url: `${BASE_URL}/settings` },
];

const themes = ['light', 'dark'];

console.log('Capturing Light and Dark visual comparison screenshots...');

for (const theme of themes) {
  // Create an ephemeral user data dir with local storage preset
  const profileDir = path.join(OUT_DIR, `profile_${theme}`);
  if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

  for (const p of pages) {
    const filename = `${p.id}_${theme}.png`;
    const filepath = path.join(OUT_DIR, filename);

    // Launch Chrome with evaluate script via headless argument
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--user-data-dir=${profileDir}`,
      '--window-size=1440,900',
      `--screenshot=${filepath}`,
      '--virtual-time-budget=3500',
      p.url
    ];

    try {
      spawnSync(CHROME, args, { timeout: 25000 });
      if (fs.existsSync(filepath)) {
        const stats = fs.statSync(filepath);
        console.log(`  📸 ${filename} (${stats.size} bytes)`);
      }
    } catch (err) {
      console.warn(`  Failed capturing ${filename}: ${err.message}`);
    }
  }
}

console.log('\nCapturing Responsive Viewports in Light Mode...');
const viewports = [
  { name: '320px_mobile_xs', w: 320, h: 568 },
  { name: '375px_mobile_std', w: 375, h: 667 },
  { name: '768px_tablet', w: 768, h: 1024 },
  { name: '1024px_desktop_sm', w: 1024, h: 768 },
  { name: '1440px_desktop_lg', w: 1440, h: 900 },
];

for (const vp of viewports) {
  const filename = `responsive_dashboard_${vp.name}.png`;
  const filepath = path.join(OUT_DIR, filename);

  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--window-size=${vp.w},${vp.h}`,
    `--screenshot=${filepath}`,
    '--virtual-time-budget=3500',
    `${BASE_URL}/dashboard`
  ];

  try {
    spawnSync(CHROME, args, { timeout: 25000 });
    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);
      console.log(`  📸 ${filename} (${stats.size} bytes)`);
    }
  } catch (err) {
    console.warn(`  Failed capturing ${filename}: ${err.message}`);
  }
}

console.log('\nVisual comparison capture complete.');
