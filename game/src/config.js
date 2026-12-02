// Lumen Reef — tunables in one place. One job: every number the game
// balances on, so a wave or a feel tweak never means hunting through logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HUD_H = 64;

export const PLAYER = {
  radius: 20,
  accel: 2600,
  maxSpeed: 340,
  drag: 3.2,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 0.9,
  dashInvuln: 0.3,
  hurtInvuln: 2.0,
  turnRate: 14,
};

export const MOTE = {
  radius: 9,
  value: 10,
  drift: 26,
  comboWindow: 2.5,
  maxCombo: 8,
};

export const PEARL = {
  radius: 14,
  value: 50,
  lifetime: 9,
};

export const LIVES_START = 3;
export const WAVE_CLEAR_BONUS = 250;

// How many motes a wave asks for, and how crowded the reef gets.
export function waveSpec(wave) {
  return {
    quota: 10 + wave * 4,
    motes: Math.min(9 + wave, 16),
    urchins: Math.min(2 + wave, 9),
    eels: Math.min(Math.floor((wave - 1) / 1), 6),
    jellies: Math.min(Math.floor((wave - 1) / 2), 5),
    hazardSpeed: 1 + (wave - 1) * 0.09,
    pearlEvery: Math.max(14 - wave, 7),
  };
}

export const COLORS = {
  deep: '#04121f',
  waterTop: '#0a2a44',
  waterBottom: '#03101e',
  sand: '#0d2b26',
  mote: '#7df9ff',
  moteCore: '#eafcff',
  pearl: '#ffd94d',
  pearlCore: '#fff6c9',
  urchin: '#b26bff',
  eel: '#ff5d8f',
  jelly: '#c77dff',
  player: '#ffe066',
  playerBelly: '#fff3b0',
  danger: '#ff4d5e',
  hudText: '#eafcff',
  hudDim: '#8fc3d4',
};
