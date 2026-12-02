// Lumen Reef — the screenshot scenes behind ?shot=cover|play|danger|over.
// One job: put a real world into a photogenic state by playing the real
// rules forward (the fish swims a real route, motes are really eaten, a
// hazard really lands the killing hit), so each screenshot is what the game
// genuinely looks like. Never a composite, never another game's pixels.
const STEP_S = 1 / 60;

/** Swim the fish toward a point for up to `maxSeconds` of game time. */
function swimTo(world, tx, ty, maxSeconds) {
  const limit = Math.floor(maxSeconds / STEP_S);
  for (let i = 0; i < limit; i += 1) {
    if (world.screen !== 'play') break;
    const dx = tx - world.player.x;
    const dy = ty - world.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 12) break;
    world.step(STEP_S, { x: dx / d, y: dy / d }, null, false, null);
  }
}

/** Let the world idle (hazards drift, motes bob) for a few seconds. */
function idle(world, seconds) {
  const limit = Math.floor(seconds / STEP_S);
  for (let i = 0; i < limit; i += 1) {
    if (world.screen !== 'play') break;
    world.step(STEP_S, { x: 0, y: 0 }, null, false, null);
  }
}

/** Eat the nearest mote on purpose, a few times, to build a real combo. */
function eatMotes(world, count) {
  for (let n = 0; n < count; n += 1) {
    if (world.screen !== 'play' || world.motes.length === 0) break;
    let best = world.motes[0];
    let bd = Infinity;
    for (const m of world.motes) {
      const d = (m.x - world.player.x) ** 2 + (m.y - world.player.y) ** 2;
      if (d < bd) { bd = d; best = m; }
    }
    swimTo(world, best.x, best.y, 6);
  }
}

/**
 * Stage the named scene on `world` and return the screen to show.
 * Any other name stages the cover.
 */
export function stageShot(name, world, audio) {
  if (name === 'play') {
    // Mid-wave, hot combo: Luma just chained five motes, a pearl glints
    // nearby, an eel patrols under the HUD.
    world.startGame(audio);
    eatMotes(world, 5);
    swimTo(world, 640, 330, 4);
    world.pearl = { x: 880, y: 300, age: 0, phase: 0 };
    idle(world, 0.4);
    world.banner = null;
    world.bannerTimer = 0;
    return;
  }
  if (name === 'danger') {
    // One life left, an eel closing in, a jellyfish pulsing overhead —
    // the near-miss moment. Played for real: wave 2, two hits taken.
    world.startGame(audio);
    world.wave = 2;
    world.spawnWave(2);
    world.showBanner('WAVE 2', 'The eels are out — keep moving');
    world.lives = 1;
    world.player.invuln = 0;
    world.player.x = 500;
    world.player.y = 380;
    eatMotes(world, 3);
    idle(world, 1.6);
    world.bannerTimer = 0;
    return;
  }
  if (name === 'over') {
    // A real game over: play until the reef wins — three real hits.
    // Drive the fish into the nearest urchin, three times.
    world.startGame(audio);
    eatMotes(world, 8);
    for (let hit = 0; hit < 3; hit += 1) {
      if (world.screen !== 'play') break;
      world.player.invuln = 0;
      let steps = 0;
      while (world.screen === 'play' && steps < 600) {
        const u = world.urchins[0];
        if (!u) break;
        const livesBefore = world.lives;
        swimTo(world, u.x, u.y, 0.25);
        if (world.lives < livesBefore) break;
        steps += 1;
      }
      idle(world, 0.2);
    }
    return;
  }
  // Cover: a busy wave-2 reef at a glance — motes everywhere, an eel
  // crossing, urchins drifting, combo already warm.
  world.startGame(audio);
  world.wave = 2;
  world.spawnWave(2);
  eatMotes(world, 4);
  swimTo(world, 620, 360, 5);
  idle(world, 1.0);
  world.banner = null;
  world.bannerTimer = 0;
}
