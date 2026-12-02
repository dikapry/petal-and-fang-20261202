// The rules and the run: title, play, pause and game over; score, combo, waves, lives and the
// night bloom. It owns the entities but never draws them, and every random choice comes from one
// seeded generator so a staged scene is identical on every paint.

import {
  BEE,
  BEST_KEY,
  BUG_TYPES,
  CLOSE_CALL,
  COMBO,
  FIELD,
  FLOWER,
  LIVES,
  TONGUE,
  WAVE,
} from './config.js';
import { clamp, damp, distance, mulberry32, pointSegmentDistance, range } from './utils.js';
import { createFlower } from './flower.js';
import { createTongue } from './tongue.js';
import { createBug, edgeSpawn, resetBugIds, updateBug } from './bugs.js';
import { beeOffscreen, createBee, updateBee } from './bees.js';
import { createParticles } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // A private window can refuse storage; the best then lasts this visit only.
  }
}

function waveHint(wave, night) {
  if (night) return 'gold stirs in the dark';
  if (wave <= 1) return 'snap the beetles · let the bees pass';
  if (wave <= 2) return 'they have found the bloom';
  if (wave <= 4) return 'shellbacks take two snaps';
  if (wave <= 6) return 'the swarm is learning the way in';
  if (wave <= 8) return 'faster now — watch the petals';
  return 'the garden is very hungry';
}

export function createGame(seed, audio) {
  const state = {
    screen: SCREEN_TITLE,
    seed: seed >>> 0,
    run: 0,
    score: 0,
    best: readBest(),
    wave: 1,
    lives: LIVES,
    combo: 1,
    comboTimer: 0,
    bestCombo: 1,
    bugsEaten: 0,
    closeCalls: 0,
    waveBugs: 0,
    waveTime: 0,
    time: 0,
    bugTimer: 1.2,
    beeTimer: 5.5,
    night: 0,
    nightTarget: 0,
    shake: 0,
    flash: 0,
    flashColor: '#d7263d',
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    snapPending: false,
    snapCatches: 0,
    newBest: false,
    muted: false,
    aimX: FIELD.width / 2,
    aimY: 180,
    overAt: 0,
  };

  const flower = createFlower();
  const tongue = createTongue();
  const particles = createParticles(mulberry32(0x51ee7));
  const bugs = [];
  const bees = [];
  const decorBugs = [];
  let decorBee = null;
  let random = mulberry32(state.seed);

  function mouth() {
    return flower.mouth();
  }

  function resetRun(nextSeed) {
    resetBugIds();
    bugs.length = 0;
    bees.length = 0;
    particles.clear();
    flower.reset();
    tongue.reset();
    state.score = 0;
    state.wave = 1;
    state.lives = LIVES;
    state.combo = 1;
    state.comboTimer = 0;
    state.bestCombo = 1;
    state.bugsEaten = 0;
    state.closeCalls = 0;
    state.waveBugs = 0;
    state.waveTime = 0;
    state.time = 0;
    state.bugTimer = 1.15;
    state.beeTimer = 5.2;
    state.night = 0;
    state.nightTarget = 0;
    state.shake = 0;
    state.flash = 0;
    state.banner = 'WAVE 1';
    state.bannerSub = waveHint(1, false);
    state.bannerTimer = 2.8;
    state.snapPending = false;
    state.snapCatches = 0;
    state.newBest = false;
    state.overAt = 0;
    random = mulberry32(nextSeed >>> 0);
    tongue.setAim(mouth(), 640, 180);
  }

  function decorateTitle() {
    decorBugs.length = 0;
    const placements = [
      ['crawler', 262, 560, -1.2],
      ['armored', 1024, 510, 1.9],
      ['golden', 908, 236, 2.4],
      ['crawler', 386, 296, 2.9],
    ];
    for (const [type, x, y, angle] of placements) {
      const bug = createBug(type, { x, y }, 2, mulberry32(0xabc + x));
      bug.heading = angle;
      bug.t = x * 0.01;
      bug.danger = 0;
      decorBugs.push(bug);
    }
    decorBee = createBee(mulberry32(0xb33), 2);
    decorBee.x = 1064;
    decorBee.y = 196;
    decorBee.baseY = 196;
    decorBee.amp = 0;
    decorBee.heading = Math.PI;
    decorBee.dir = -1;
    decorBee.pollen = false;
    decorBee.t = 2.3;
  }

  function start() {
    state.run += 1;
    resetRun(state.seed + state.run * 7919);
    state.screen = SCREEN_PLAY;
    audio.click();
  }

  function restart() {
    state.run += 1;
    resetRun(state.seed + state.run * 7919);
    state.screen = SCREEN_PLAY;
    audio.click();
  }

  function primary() {
    if (state.screen === SCREEN_TITLE) {
      start();
      return true;
    }
    if (state.screen === SCREEN_OVER) {
      restart();
      return true;
    }
    if (state.screen === SCREEN_PAUSED) {
      state.screen = SCREEN_PLAY;
      audio.click();
      return true;
    }
    if (state.screen === SCREEN_PLAY) {
      const launched = tongue.snap(mouth());
      if (launched) {
        state.snapPending = true;
        state.snapCatches = 0;
        audio.snap();
      }
      return launched;
    }
    return false;
  }

  function setAim(x, y) {
    state.aimX = x;
    state.aimY = y;
    tongue.setAim(mouth(), x, y);
  }

  function togglePause() {
    if (state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSED;
      audio.click();
    } else if (state.screen === SCREEN_PAUSED) {
      state.screen = SCREEN_PLAY;
      audio.click();
    }
  }

  function toggleMute() {
    state.muted = audio.toggleMute();
    return state.muted;
  }

  /** A bug was eaten: pay the combo, remember a close call, and feed the wave counter. */
  function eatBug(bug) {
    const close = distance(bug.x, bug.y, mouth().x, mouth().y) <= CLOSE_CALL;
    let points = BUG_TYPES[bug.type].score * state.combo;
    if (close) {
      points = Math.round(points * 1.5);
      state.closeCalls += 1;
    }
    state.score += points;
    state.bugsEaten += 1;
    state.waveBugs += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboTimer = COMBO.window;

    const colors = bug.type === 'golden' ? '#ffe0a1' : '#f2b134';
    particles.emit('pollen', bug.x, bug.y, bug.type === 'golden' ? 16 : 9, {
      color: colors,
    });
    particles.emit('ring', bug.x, bug.y, 1, {
      radius: 10,
      grow: 180,
      life: 0.4,
      color: close ? '#ff7d8a' : '#f2e8d5',
      width: 2,
    });
    particles.pop(`+${points}`, bug.x, bug.y - 24, {
      color: close ? '#ff9aa3' : '#ffe0a1',
      size: close ? 30 : 25,
    });
    if (close) {
      particles.pop('CLOSE CALL', bug.x, bug.y - 54, { color: '#ff7d8a', size: 15 });
    }
    if (bug.type === 'golden') audio.bonus();
    else audio.chomp(state.combo);
    state.shake = Math.max(state.shake, bug.type === 'armored' ? 0.28 : 0.16);
  }

  function damage(reason, x, y) {
    if (state.screen !== SCREEN_PLAY) return;
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 1;
    state.flash = 1;
    state.flashColor = '#d7263d';
    flower.damage();
    particles.emit('petal', mouth().x, mouth().y - 26, 7, { color: '#f2e8d5' });
    particles.emit('spark', x, y, 10, { color: '#d7263d' });
    particles.emit('ring', x, y, 1, { radius: 16, grow: 260, life: 0.45, color: '#d7263d', width: 4 });
    particles.pop(reason, x, y - 30, { color: '#ff6b7c', size: 30 });
    if (reason === 'STUNG') audio.sting();
    else audio.crack();
    if (state.lives <= 0) {
      state.lives = 0;
      state.screen = SCREEN_OVER;
      state.overAt = state.time;
      state.banner = '';
      flower.setWither(true);
      particles.emit('petal', mouth().x, mouth().y, 10, { color: '#e8dcc4' });
      if (state.score > state.best) {
        state.best = state.score;
        state.newBest = true;
        saveBest(state.best);
      }
      audio.gameOver();
    }
  }

  function pollinate(bee) {
    state.score += BEE.pollinate;
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboTimer = COMBO.window;
    particles.emit('pollen', bee.x, bee.y, 14, { color: '#ffe0a1' });
    particles.emit('ring', bee.x, bee.y, 1, { radius: 10, grow: 150, life: 0.55, color: '#ffb703', width: 3 });
    particles.pop(`POLLEN +${BEE.pollinate}`, bee.x, bee.y - 26, { color: '#7fd6c9', size: 22 });
    audio.pollinate();
  }

  function bugInterval() {
    return Math.max(0.42, 1.52 - state.wave * 0.086) * range(random, 0.8, 1.18);
  }

  function beeInterval() {
    return Math.max(2.3, 8.0 - state.wave * 0.4) * range(random, 0.82, 1.25);
  }

  function chooseBugType() {
    const nightBoost = state.nightTarget > 0 ? 0.13 : 0;
    const goldChance = Math.min(0.24, 0.03 + state.wave * 0.004 + nightBoost);
    const armoredChance = Math.min(0.43, 0.05 + state.wave * 0.032);
    const roll = random();
    if (roll < goldChance) return 'golden';
    if (roll < goldChance + armoredChance) return 'armored';
    return 'crawler';
  }

  function spawnBug(type = chooseBugType()) {
    const bug = createBug(type, edgeSpawn(random), state.wave, random);
    bug.heading = Math.atan2(FLOWER.mouthY - bug.y, FLOWER.x - bug.x);
    bugs.push(bug);
  }

  function spawnBee() {
    bees.push(createBee(random, state.wave));
  }

  function advanceWave() {
    state.wave += 1;
    state.waveTime = 0;
    state.waveBugs = 0;
    const night = state.wave % WAVE.nightEvery === 0;
    state.nightTarget = night ? 1 : 0;
    state.banner = night ? 'NIGHT BLOOM' : `WAVE ${state.wave}`;
    state.bannerSub = waveHint(state.wave, night);
    state.bannerTimer = night ? 3.4 : 2.4;
    particles.emit('ring', mouth().x, mouth().y, 1, {
      radius: 24,
      grow: 330,
      life: 0.9,
      color: night ? '#ffb703' : '#f2e8d5',
      width: 3,
    });
    if (night) {
      audio.nightBloom();
      spawnBug('golden');
      spawnBug('golden');
      if (bugs.length < 10) spawnBug('armored');
      if (bees.length < 4) spawnBee();
    } else {
      audio.waveUp();
    }
  }

  function update(dt) {
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 3.4);
    state.flash = Math.max(0, state.flash - dt * 3.2);
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    flower.update(dt, state.time);
    particles.update(dt);

    if (state.screen !== SCREEN_PLAY) return;

    state.night = damp(state.night, state.nightTarget, 1.5, dt);
    state.waveTime += dt;

    if (state.combo > 1) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer <= 0) {
        state.combo = 1;
      }
    }

    // Move the bugs; a bug that has reached the maw is only a candidate until the tongue has had
    // its say this frame.
    for (let index = 0; index < bugs.length; index += 1) {
      const bug = bugs[index];
      bug.atMouth = updateBug(bug, dt, mouth(), state.time) === 'bite';
    }

    tongue.update(dt, mouth());

    // The tongue's bulb sweeps a segment this frame: that segment is what catches.
    if (tongue.active()) {
      const tip = tongue.state;
      for (let index = 0; index < bugs.length; index += 1) {
        const bug = bugs[index];
        if (bug.dead || tip.struck.has(bug.id)) continue;
        const reach = bug.radius + TONGUE.catchRadius;
        const hit =
          pointSegmentDistance(bug.x, bug.y, tip.prevX, tip.prevY, tip.tipX, tip.tipY) <= reach ||
          distance(bug.x, bug.y, tip.tipX, tip.tipY) <= reach;
        if (!hit) continue;
        tip.struck.add(bug.id);
        state.snapCatches += 1;
        bug.hp -= 1;
        bug.flash = 1;
        if (bug.hp <= 0) {
          bug.dead = true;
          eatBug(bug);
        } else {
          bug.cracked = true;
          bug.speed *= 0.8;
          particles.emit('shard', bug.x, bug.y, 9, { color: bug.shell });
          particles.emit('spark', bug.x, bug.y, 5, { color: '#f2e8d5' });
          particles.pop('CRACK', bug.x, bug.y - 24, { color: '#f2e8d5', size: 18 });
          bug.x += (bug.x - mouth().x) * 0.08;
          bug.y += (bug.y - mouth().y) * 0.08;
          audio.crack();
          state.shake = Math.max(state.shake, 0.24);
        }
      }

      // A bee is only stung by the tongue's bulb, not by the vine's length: the rule is about
      // aiming at a bee, and a bee crossing behind a snap must never cost a petal.
      const bulbX = tip.tipX - tongue.state.dirX * 40;
      const bulbY = tip.tipY - tongue.state.dirY * 40;
      const bloom = mouth();
      for (let index = 0; index < bees.length; index += 1) {
        const bee = bees[index];
        if (bee.dead || tip.struck.has(bee)) continue;
        // Inside the bloom a bee is pollinating, not a target: the maw is not part of the snap.
        if (distance(bee.x, bee.y, bloom.x, bloom.y) < 104) continue;
        const reach = bee.radius + 7;
        if (pointSegmentDistance(bee.x, bee.y, bulbX, bulbY, tip.tipX, tip.tipY) <= reach) {
          tip.struck.add(bee);
          bee.dead = true;
          particles.emit('pollen', bee.x, bee.y, 8, { color: '#ffb703' });
          damage('STUNG', bee.x, bee.y);
        }
      }
    }

    // A bug that touched the maw bites only if that same snap did not eat it first.
    for (let index = 0; index < bugs.length; index += 1) {
      const bug = bugs[index];
      if (!bug.dead && bug.atMouth) {
        bug.dead = true;
        const bx = bug.x;
        const by = bug.y;
        damage('BITTEN', bx, by);
      }
    }

    for (let index = 0; index < bees.length; index += 1) {
      const bee = bees[index];
      if (bee.dead) continue;
      if (updateBee(bee, dt, mouth()) === 'pollinate') pollinate(bee);
      if (beeOffscreen(bee)) bee.dead = true;
    }

    for (let index = bugs.length - 1; index >= 0; index -= 1) if (bugs[index].dead) bugs.splice(index, 1);
    for (let index = bees.length - 1; index >= 0; index -= 1) if (bees[index].dead) bees.splice(index, 1);

    if (state.snapPending && !tongue.active()) {
      if (state.snapCatches === 0) {
        state.combo = 1;
        state.comboTimer = 0;
        particles.pop('MISS', state.aimX, state.aimY, { color: '#9e907a', size: 18 });
        audio.miss();
      }
      state.snapPending = false;
    }

    // Spawn pressure grows with the wave; a hard cap keeps the screen readable.
    if (state.screen === SCREEN_PLAY) {
      const maxBugs = Math.min(9, 2 + Math.ceil(state.wave * 0.7));
      state.bugTimer -= dt;
      if (state.bugTimer <= 0) {
        if (bugs.length < maxBugs) spawnBug();
        state.bugTimer = bugInterval();
      }
      state.beeTimer -= dt;
      if (state.beeTimer <= 0) {
        if (bees.length < 4) spawnBee();
        state.beeTimer = beeInterval();
      }

      if (state.waveBugs >= WAVE.bugs || state.waveTime >= WAVE.seconds) advanceWave();
    }
  }

  /** Freeze a deterministic frame of the game for the screenshot scenes. */
  function stage(name) {
    decorBugs.length = 0;
    decorBee = null;
    bugs.length = 0;
    bees.length = 0;
    particles.clear();
    flower.reset();
    tongue.reset();
    state.banner = '';
    state.bannerSub = '';
    state.bannerTimer = 0;
    state.flash = 0;
    state.shake = 0;
    state.snapPending = false;
    state.newBest = false;
    state.time = 9.4;
    state.combo = 1;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.score = 0;
    state.wave = 1;
    state.night = 0;
    state.nightTarget = 0;

    const place = (type, x, y, wave = state.wave, options = {}) => {
      const bug = createBug(type, { x, y }, wave, mulberry32(0xc0ffee + Math.round(x * 13 + y)));
      bug.heading = Math.atan2(mouth().y - y, mouth().x - x);
      bug.danger = clamp(1 - (distance(x, y, mouth().x, mouth().y) - 96) / 110, 0, 1);
      bug.t = (x + y) * 0.01;
      if (options.cracked) {
        bug.cracked = true;
        bug.hp = 1;
      }
      if (options.flash) bug.flash = options.flash;
      bugs.push(bug);
      return bug;
    };

    const placeBee = (x, y, pollen, angle = Math.PI) => {
      const bee = createBee(mulberry32(0xbee5 + Math.round(x)), 4);
      bee.x = x;
      bee.y = y;
      bee.baseY = y;
      bee.dir = angle > Math.PI / 2 || angle < -Math.PI / 2 ? -1 : 1;
      bee.pollen = pollen;
      bee.heading = angle;
      bee.amp = 0;
      bee.t = 1.7;
      bees.push(bee);
      return bee;
    };

    if (name === 'title') {
      state.screen = SCREEN_TITLE;
      state.best = 12480;
      flower.update(0.016, 3.2);
      decorateTitle();
      return;
    }

    if (name === 'cover') {
      state.screen = SCREEN_PLAY;
      state.score = 18450;
      state.best = 26310;
      state.wave = 7;
      state.combo = 6;
      state.comboTimer = 2.3;
      state.lives = 3;
      state.waveBugs = 7;
      state.waveTime = 12.6;
      state.time = 18.2;
      flower.update(0.016, state.time);
      place('armored', 488, 512, 7, { cracked: true });
      const target = place('golden', 928, 246, 7);
      place('crawler', 306, 338, 7);
      place('crawler', 782, 590, 7);
      place('armored', 862, 372, 7);
      placeBee(1046, 452, true, Math.PI);
      placeBee(1096, 286, false, Math.PI * 0.92);
      // A long diagonal snap: the tongue is the clearest read of what the player does.
      const angle = Math.atan2(target.y - mouth().y, target.x - mouth().x);
      const reach = Math.hypot(target.x - mouth().x, target.y - mouth().y) - 10;
      tongue.pose(mouth(), angle, reach, 0.84, 'extend');
      particles.emit('pollen', target.x, target.y, 14, { color: '#ffe0a1' });
      particles.emit('ring', target.x, target.y, 1, { radius: 14, grow: 170, life: 0.7, color: '#f2e8d5', width: 2 });
      particles.pop('+150', target.x, target.y - 40, { color: '#ffe0a1', size: 28 });
      particles.emit('pollen', 720, 386, 8, { color: '#f2b134' });
      particles.emit('pollen', 604, 514, 6, { color: '#f2b134' });
      return;
    }

    if (name === 'swarm') {
      state.screen = SCREEN_PLAY;
      state.score = 54280;
      state.best = 58940;
      state.wave = 12;
      state.combo = 9;
      state.comboTimer = 3.05;
      state.lives = 2;
      state.night = 1;
      state.nightTarget = 1;
      state.bugsEaten = 121;
      state.waveBugs = 8;
      state.waveTime = 17.4;
      state.time = 32.7;
      flower.state.petalsLost = 2;
      flower.update(0.016, state.time);
      const target = place('golden', 778, 306, 12, { flash: 0.25 });
      place('armored', 430, 338, 12);
      place('armored', 512, 556, 12, { cracked: true });
      place('crawler', 356, 474, 12);
      place('crawler', 878, 438, 12);
      place('crawler', 744, 568, 12);
      place('golden', 968, 286, 12);
      place('armored', 246, 258, 12);
      place('crawler', 1042, 502, 12);
      placeBee(712, 456, true, Math.PI);
      placeBee(286, 202, false, Math.PI * 0.1);
      placeBee(1112, 352, false, Math.PI);
      const angle = Math.atan2(target.y - mouth().y, target.x - mouth().x);
      tongue.pose(mouth(), angle, 258, 0.62, 'extend');
      for (let index = 0; index < 18; index += 1) {
        particles.emit('pollen', 700 + Math.sin(index) * 90, 400 + Math.cos(index * 1.7) * 70, 2, {
          color: index % 3 === 0 ? '#ffb703' : '#f2b134',
        });
      }
      particles.emit('shard', 610, 392, 10, { color: '#c2c9a8' });
      particles.pop('+450', 690, 350, { color: '#ffe0a1', size: 30 });
      return;
    }

    if (name === 'gameover') {
      state.screen = SCREEN_OVER;
      state.score = 42875;
      state.best = 61320;
      state.wave = 11;
      state.combo = 1;
      state.lives = 0;
      state.bugsEaten = 104;
      state.bestCombo = 8;
      state.closeCalls = 19;
      state.time = 26.4;
      state.overAt = 22;
      flower.state.petalsLost = 6;
      flower.state.wither = 1;
      flower.state.witherTarget = 1;
      flower.update(0.016, state.time);
      particles.emit('petal', 620, 470, 12, { color: '#e8dcc4' });
      for (let index = 0; index < 80; index += 1) particles.update(1 / 60);
      particles.emit('pollen', 640, 618, 6, { color: '#9e907a' });
      return;
    }

    // Any unknown scene falls back to the cover, never to a blank frame.
    state.screen = SCREEN_PLAY;
    state.score = 18450;
    state.wave = 7;
    state.combo = 6;
    state.lives = 3;
    flower.update(0.016, 1.8);
  }

  decorateTitle();
  tongue.setAim(mouth(), 640, 180);

  return {
    state,
    flower,
    tongue,
    particles,
    bugs,
    bees,
    decorBugs,
    get decorBee() {
      return decorBee;
    },
    mouth,
    resetRun,
    start,
    restart,
    primary,
    setAim,
    togglePause,
    toggleMute,
    update,
    stage,
  };
}
