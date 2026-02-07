// themes.js
import * as THREE from "three";

export const THEMES = {
  mall: {
    name: "Mall After Close",
    baseH: 0.62,            // bluish neon
    bg: new THREE.Color().setHSL(0.62, 0.35, 0.06),
    fogColor: new THREE.Color().setHSL(0.62, 0.25, 0.08),
    fogDensity: 0.028,
    lightH: 0.70,
    lightIntensity: 0.85,
    floorStyle: { sat: 0.25, lum: [0.05, 0.12], rough: [0.85, 1.0], metal: [0.0, 0.08] },
    props: { pillars: 0.10, signage: 0.08, vents: 0.06 },
    post: { sat: 2.2, wb: [1.15, 0.95], ca: 0.012, noise: 0.16, channelMix: 0.35, warp: 0.22 }
  },

  parking_lot: {
    name: "Parking Lot Sodium",
    baseH: 0.10,            // amber sodium + cyan shadows
    bg: new THREE.Color().setHSL(0.10, 0.35, 0.05),
    fogColor: new THREE.Color().setHSL(0.55, 0.20, 0.07),
    fogDensity: 0.030,
    lightH: 0.12,
    lightIntensity: 0.75,
    floorStyle: { sat: 0.18, lum: [0.04, 0.09], rough: [0.90, 1.0], metal: [0.0, 0.05] },
    props: { pillars: 0.05, signage: 0.04, vents: 0.02 },
    post: { sat: 2.6, wb: [1.25, 0.85], ca: 0.015, noise: 0.18, channelMix: 0.40, warp: 0.20 }
  },

  thrift_store: {
    name: "Thrift Fluorescent",
    baseH: 0.33,            // sickly green/cyan
    bg: new THREE.Color().setHSL(0.33, 0.28, 0.05),
    fogColor: new THREE.Color().setHSL(0.50, 0.18, 0.07),
    fogDensity: 0.026,
    lightH: 0.30,
    lightIntensity: 0.80,
    floorStyle: { sat: 0.22, lum: [0.05, 0.11], rough: [0.88, 1.0], metal: [0.0, 0.06] },
    props: { pillars: 0.07, signage: 0.09, vents: 0.05 },
    post: { sat: 2.4, wb: [0.85, 1.20], ca: 0.013, noise: 0.17, channelMix: 0.45, warp: 0.25 }
  },

  warehouse: {
    name: "Warehouse Cathedral",
    baseH: 0.78,            // magenta/blue industrial
    bg: new THREE.Color().setHSL(0.78, 0.35, 0.05),
    fogColor: new THREE.Color().setHSL(0.78, 0.20, 0.07),
    fogDensity: 0.032,
    lightH: 0.80,
    lightIntensity: 0.90,
    floorStyle: { sat: 0.20, lum: [0.04, 0.10], rough: [0.92, 1.0], metal: [0.0, 0.07] },
    props: { pillars: 0.16, signage: 0.04, vents: 0.08 },
    post: { sat: 2.3, wb: [1.10, 0.90], ca: 0.016, noise: 0.15, channelMix: 0.38, warp: 0.30 }
  }
};

export function pickThemeByDreamLevel(dreamLevel) {
  // simple rotation; you can replace with weighted logic or triggers
  const keys = Object.keys(THEMES);
  return THEMES[keys[dreamLevel % keys.length]];
}
