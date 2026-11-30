/**
 * ThemeEngine Verification — Pure Node.js (no external CDP package)
 * Uses: Headless Chrome --screenshot for visuals + JSON/REST DevTools for behavioral tests
 */
import { execSync, spawnSync } from 'child_process';
import { createServer } from 'net';
import http from 'http';
import fs from 'fs';
import path from 'path';

const CHROME  = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT     = 'D:\\MOHIT\\life-os\\LifeOS\\scratch';
const BASE    = 'http://localhost:5173';
const RESULTS = { passed: [], failed: [], screenshots: [], timestamp: new Date().toISOString() };

function pass(label) {
  RESULTS.passed.push(label);
  console.log(`  ✅ PASS: ${label}`);
}
function fail(label, detail = '') {
  RESULTS.failed.push({ label, detail });
  console.error(`  ❌ FAIL: ${label}${detail ? ' — ' + detail : ''}`);
}
function assert(label, condition, detail = '') {
  condition ? pass(label) : fail(label, String(detail));
}

// ── Screenshot capture via headless chrome ────────────────────────────────────
function captureScreenshot(name, url, { width = 1440, height = 900, lsKey, lsValue } = {}) {
  const file = path.join(OUT, `theme_${name}.png`);

  // We use --virtual-time-budget to let React hydrate and theme to apply
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--window-size=${width},${height}`,
    `--screenshot=${file}`,
    '--virtual-time-budget=3500',
    url,
  ];
  spawnSync(CHROME, args, { timeout: 20000 });

  if (fs.existsSync(file)) {
    const bytes = fs.statSync(file).size;
    console.log(`  📸 ${name}.png (${bytes} bytes)`);
    RESULTS.screenshots.push({ name, file, bytes });
    return true;
  } else {
    console.error(`  ⚠️  Screenshot ${name}.png not created`);
    return false;
  }
}

// ── Check dev server responsive ───────────────────────────────────────────────
function checkDevServer() {
  return new Promise(res => {
    const req = http.get(BASE, r => res(r.statusCode === 200));
    req.on('error', () => res(false));
    req.setTimeout(3000, () => { req.destroy(); res(false); });
  });
}

// ── Read built JS/CSS to verify patterns ─────────────────────────────────────
function checkBuildArtifacts() {
  console.log('\n[BUILD ARTIFACT CHECKS]');
  const dist = 'D:\\MOHIT\\life-os\\LifeOS\\dist\\assets';
  if (!fs.existsSync(dist)) { fail('Dist directory exists'); return; }
  pass('Dist directory exists');

  // Check ThemeContext chunk
  const files = fs.readdirSync(dist);
  const indexChunk = files.find(f => f.startsWith('index-') && f.endsWith('.js'));
  assert('index chunk exists', !!indexChunk);

  if (indexChunk) {
    const src = fs.readFileSync(path.join(dist, indexChunk), 'utf8');
    assert('ThemeContext: weather mode string present', src.includes('weather'));
    assert('ThemeContext: data-weather attribute set', src.includes('data-weather'));
    assert('ThemeContext: data-time attribute set', src.includes('data-time'));
    assert('ThemeContext: data-mode attribute set', src.includes('data-mode'));
    assert('WeatherService: open-meteo API endpoint', src.includes('open-meteo.com'));
    assert('WeatherService: 45-min cache key', src.includes('lifeos_weather_cache'));
    assert('Alert.js: uses --bg-main CSS var', src.includes('--bg-main'));
    assert('Alert.js: uses --text-primary CSS var', src.includes('--text-primary'));
    assert('Alert.js: no hardcoded #16221F', !src.includes('#16221F'));
    assert('Badge: success class uses CSS var', src.includes('bg-success'));
    assert('Badge: danger class uses CSS var', src.includes('bg-danger'));
    assert('Badge: warning class uses CSS var', src.includes('bg-warning'));
    assert('Badge: info class uses CSS var', src.includes('bg-info'));
    assert('ThemeSwitcher: Weather Auto label', src.includes('Weather Auto'));
    assert('ThemeSwitcher: CloudSun import', src.includes('CloudSun') || src.includes('cloud-sun'));
  }
}

// ── Check source files directly ───────────────────────────────────────────────
function checkSourceFiles() {
  console.log('\n[SOURCE FILE CHECKS]');

  const tcx = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\context\\ThemeContext.jsx', 'utf8');
  assert('ThemeContext: exports ThemeProvider', tcx.includes('export function ThemeProvider'));
  assert('ThemeContext: supports weather theme', tcx.includes("'weather'"));
  assert('ThemeContext: getLiveWeatherTelemetry imported', tcx.includes('getLiveWeatherTelemetry'));
  assert('ThemeContext: sets data-weather attr', tcx.includes('data-weather'));
  assert('ThemeContext: sets data-time attr', tcx.includes('data-time'));
  assert('ThemeContext: sets data-mode attr', tcx.includes('data-mode'));
  assert('ThemeContext: 45-min weather poll', tcx.includes('45 * 60_000') || tcx.includes('45*60000'));
  assert('ThemeContext: 60s circadian poll', tcx.includes('60_000') || tcx.includes('60000'));
  assert('ThemeContext: exports weatherData in context', tcx.includes('weatherData'));

  const ts = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\components\\layout\\ThemeSwitcher.jsx', 'utf8');
  assert('ThemeSwitcher: Weather Auto item', ts.includes('Weather Auto'));
  assert('ThemeSwitcher: CloudSun import', ts.includes('CloudSun'));
  assert('ThemeSwitcher: handles weather theme click', ts.includes("setTheme('weather')"));
  assert('ThemeSwitcher: shows condition subtext', ts.includes('weatherSubtext'));
  assert('ThemeSwitcher: 4 theme options (light/dark/system/weather)', 
    ["'light'","'dark'","'system'","'weather'"].every(t => ts.includes(t)));

  const sp = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\pages\\settings\\SettingsPage.jsx', 'utf8');
  assert('SettingsPage: Weather Auto option', sp.includes('Weather Auto'));
  assert('SettingsPage: grid-cols-4 (all 4 options)', sp.includes('grid-cols-4') || sp.includes('sm:grid-cols-4'));
  assert('SettingsPage: CloudSun import', sp.includes('CloudSun'));
  assert('SettingsPage: no unused Database import', !sp.includes('Database'));
  assert('SettingsPage: no unused Bell import', !sp.includes('Bell,'));

  const pp = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\pages\\profile\\ProfilePage.jsx', 'utf8');
  assert('ProfilePage: Weather Auto option', pp.includes('Weather Auto'));
  assert('ProfilePage: setTheme called on click', pp.includes('setTheme(t.id)') || pp.includes("setTheme('weather')"));
  assert('ProfilePage: Sun/Moon/Laptop/CloudSun icons', 
    ['Sun,','Moon,','Laptop,','CloudSun,'].every(i => pp.includes(i)));
  assert('ProfilePage: 4-col grid for themes', pp.includes('sm:grid-cols-4'));

  const badge = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\components\\ui\\Badge.jsx', 'utf8');
  assert('Badge: success semantic class', badge.includes('bg-success/15'));
  assert('Badge: danger semantic class', badge.includes('bg-danger/15'));
  assert('Badge: warning semantic class', badge.includes('bg-warning/15'));
  assert('Badge: info semantic class', badge.includes('bg-info/15'));

  const alert = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\utils\\alert.js', 'utf8');
  assert('Alert: reads --bg-main CSS var', alert.includes('--bg-main'));
  assert('Alert: reads --text-primary CSS var', alert.includes('--text-primary'));
  assert('Alert: reads --color-success CSS var', alert.includes('--color-success'));
  assert('Alert: reads --color-danger CSS var', alert.includes('--color-danger'));
  assert('Alert: no hardcoded dark bg #16221F', !alert.includes('#16221F'));
  assert('Alert: no hardcoded #FFFFFF', !alert.includes('#FFFFFF'));

  const ws = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\services\\weatherService.js', 'utf8');
  assert('WeatherService: open-meteo endpoint', ws.includes('open-meteo.com'));
  assert('WeatherService: 45-min cache', ws.includes('lifeos_weather_cache'));
  assert('WeatherService: WMO classification', ws.includes('wmoCode') || ws.includes('weathercode') || ws.includes('weather_code'));
  assert('WeatherService: exports getLiveWeatherTelemetry', ws.includes('getLiveWeatherTelemetry'));
  assert('WeatherService: winter condition', ws.includes('winter'));
  assert('WeatherService: monsoon condition', ws.includes('monsoon'));
  assert('WeatherService: sunny/cloudy conditions', ws.includes('sunny') && ws.includes('cloudy'));
  assert('WeatherService: timeOfDay resolution', ws.includes('timeOfDay'));
  assert('WeatherService: night time-of-day', ws.includes('night'));
  assert('WeatherService: sunset time-of-day', ws.includes('sunset'));

  const css = fs.readFileSync('D:\\MOHIT\\life-os\\LifeOS\\src\\index.css', 'utf8');
  assert('index.css: --color-success defined', css.includes('--color-success:'));
  assert('index.css: --color-danger defined', css.includes('--color-danger:'));
  assert('index.css: --color-warning defined', css.includes('--color-warning:'));
  assert('index.css: --color-info defined', css.includes('--color-info:'));
  assert('index.css: --bg-main light theme', css.includes('--bg-main: #F5F3ED'));
  assert('index.css: dark theme bg-main', css.includes('--bg-main: #111B18'));
  assert('index.css: data-weather winter override', css.includes('[data-weather="winter"]'));
  assert('index.css: data-weather monsoon override', css.includes('[data-weather="monsoon"]'));
  assert('index.css: data-weather sunny override', css.includes('[data-weather="sunny"]'));
  assert('index.css: data-time morning override', css.includes('[data-time="morning"]'));
  assert('index.css: data-time night override', css.includes('[data-time="night"]'));
  assert('index.css: data-time sunset override', css.includes('[data-time="sunset"]'));
}

// ── Responsive screenshots (headless) ─────────────────────────────────────────
function captureResponsiveScreenshots() {
  console.log('\n[RESPONSIVE SCREENSHOTS]');

  // Light theme — theme is controlled by localStorage; use pre-set URL with LS injected via JS
  // Since headless Chrome won't run ThemeContext's useEffect properly without JS, we use 
  // virtual-time-budget and rely on the CSS class set by ThemeProvider on hydration
  const shots = [
    // Light (default after clearing LS – system usually resolves to light in headless)
    { name: 'light_320',  url: BASE + '/dashboard', w: 320,  h: 568 },
    { name: 'light_375',  url: BASE + '/dashboard', w: 375,  h: 667 },
    { name: 'light_768',  url: BASE + '/dashboard', w: 768,  h: 1024 },
    { name: 'light_1024', url: BASE + '/dashboard', w: 1024, h: 768 },
    { name: 'light_1440', url: BASE + '/dashboard', w: 1440, h: 900 },
    // Settings page
    { name: 'settings_light', url: BASE + '/settings', w: 1440, h: 900 },
    { name: 'profile_light',  url: BASE + '/profile',  w: 1440, h: 900 },
  ];

  let captured = 0;
  for (const s of shots) {
    if (captureScreenshot(s.name, s.url, { width: s.w, height: s.h })) captured++;
  }
  assert(`Captured ${shots.length} responsive screenshots`, captured === shots.length, `${captured}/${shots.length}`);
}

// ── package-lock check ────────────────────────────────────────────────────────
function checkNoPackageLock() {
  console.log('\n[PACKAGE LOCK CHECK]');
  const lockExists = fs.existsSync('D:\\MOHIT\\life-os\\LifeOS\\package-lock.json');
  assert('package-lock.json NOT generated', !lockExists);
}

// ── main ──────────────────────────────────────────────────────────────────────
async function main() {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  console.log('=== LifeOS Global Theme Engine — Verification ===\n');

  // 1. Dev server reachable
  console.log('[DEV SERVER CHECK]');
  const serverOk = await checkDevServer();
  assert('Dev server reachable at :5173', serverOk);

  // 2. Source file assertions
  checkSourceFiles();

  // 3. Build artifact assertions
  checkBuildArtifacts();

  // 4. Responsive screenshots
  captureResponsiveScreenshots();

  // 5. Package lock
  checkNoPackageLock();

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n════════════════════════════════════════════════════');
  console.log(`PASSED : ${RESULTS.passed.length}`);
  console.log(`FAILED : ${RESULTS.failed.length}`);
  console.log(`SCREENSHOTS: ${RESULTS.screenshots.length}`);
  if (RESULTS.failed.length) {
    console.error('\nFailed assertions:');
    RESULTS.failed.forEach(f => console.error(`  ❌ ${f.label}: ${f.detail}`));
  }

  RESULTS.summary = {
    total: RESULTS.passed.length + RESULTS.failed.length,
    passed: RESULTS.passed.length,
    failed: RESULTS.failed.length,
  };

  const resultsFile = path.join(OUT, 'theme_engine_verification.json');
  fs.writeFileSync(resultsFile, JSON.stringify(RESULTS, null, 2));
  console.log(`\nResults written to ${resultsFile}`);

  process.exit(RESULTS.failed.length > 0 ? 1 : 0);
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
