// world_stream.js
import * as THREE from "three";

export class WorldStream {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.chunkSize = 18;        // world units per chunk cell
    this.radius = 4;            // chunks around player (diameter ~ 9x9 chunks)
    this.chunks = new Map();    // key -> chunk group

    this.rngSeed = Math.random() * 99999;

    // Shared geos (low micro-detail)
    this.tileGeo = new THREE.BoxGeometry(this.chunkSize, 1.0, this.chunkSize);
    this.pillarGeo = new THREE.BoxGeometry(1.2, 10, 1.2);
    this.signGeo = new THREE.BoxGeometry(6, 2.2, 0.25);
    this.ventGeo = new THREE.BoxGeometry(2.2, 0.6, 2.2);
  }

  _key(cx, cz) { return `${cx},${cz}`; }

  _hash(n) { return (Math.sin(n) * 10000) % 1; }

  _rand(min, max) {
    this.rngSeed += 1;
    const r = this._hash(this.rngSeed);
    const rr = r < 0 ? -r : r;
    return min + (max - min) * rr;
  }

  clear() {
    for (const [, ch] of this.chunks) ch.group.removeFromParent();
    this.chunks.clear();
  }

  setTheme(theme) {
    this.theme = theme;
    // You can keep chunks and just recolor; for now we rebuild for hard theme cuts.
    this.clear();
  }

  update(playerPos) {
    const cx0 = Math.floor(playerPos.x / this.chunkSize);
    const cz0 = Math.floor(playerPos.z / this.chunkSize);

    // load needed
    for (let dz = -this.radius; dz <= this.radius; dz++) {
      for (let dx = -this.radius; dx <= this.radius; dx++) {
        const cx = cx0 + dx;
        const cz = cz0 + dz;
        const key = this._key(cx, cz);
        if (!this.chunks.has(key)) this._spawnChunk(cx, cz);
      }
    }

    // unload far
    for (const [key, ch] of this.chunks) {
      const dist = Math.max(Math.abs(ch.cx - cx0), Math.abs(ch.cz - cz0));
      if (dist > this.radius + 1) {
        ch.group.removeFromParent();
        this.chunks.delete(key);
      }
    }
  }

  _makeFloorMaterial() {
    const fs = this.theme.floorStyle;
    const h = (this.theme.baseH + this._rand(-0.08, 0.08) + 1) % 1;
    const s = fs.sat + this._rand(-0.06, 0.08);
    const l = this._rand(fs.lum[0], fs.lum[1]);

    return new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(h, s, l),
      roughness: this._rand(fs.rough[0], fs.rough[1]),
      metalness: this._rand(fs.metal[0], fs.metal[1])
    });
  }

  _spawnChunk(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx * this.chunkSize, 0, cz * this.chunkSize);

    // base tile
    const tile = new THREE.Mesh(this.tileGeo, this._makeFloorMaterial());
    tile.position.y = -0.5;
    tile.rotation.y = Math.round(this._rand(0, 3)) * (Math.PI / 2);
    g.add(tile);

    // low-detail props / landmarks
    const p = this.theme.props;
    if (Math.random() < p.pillars) {
      const pillar = new THREE.Mesh(
        this.pillarGeo,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL((this.theme.baseH + 0.12) % 1, 0.18, this._rand(0.15, 0.35)),
          roughness: 0.9,
          metalness: 0.04
        })
      );
      pillar.position.set(this._rand(-7, 7), 5, this._rand(-7, 7));
      pillar.scale.y = this._rand(0.7, 2.4);
      g.add(pillar);
    }

    if (Math.random() < p.signage) {
      const sign = new THREE.Mesh(
        this.signGeo,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL((this.theme.baseH + 0.45) % 1, 0.35, this._rand(0.12, 0.30)),
          roughness: 0.8,
          metalness: 0.02,
          emissive: new THREE.Color().setHSL((this.theme.baseH + 0.45) % 1, 0.6, 0.06),
          emissiveIntensity: 1.1
        })
      );
      sign.position.set(this._rand(-6, 6), this._rand(2.4, 4.2), this._rand(-6, 6));
      sign.rotation.y = this._rand(0, Math.PI * 2);
      g.add(sign);
    }

    if (Math.random() < p.vents) {
      const vent = new THREE.Mesh(
        this.ventGeo,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setHSL((this.theme.baseH + 0.02) % 1, 0.12, this._rand(0.10, 0.22)),
          roughness: 1.0,
          metalness: 0.03
        })
      );
      vent.position.set(this._rand(-7, 7), 0.05, this._rand(-7, 7));
      vent.rotation.y = this._rand(0, Math.PI * 2);
      g.add(vent);
    }

    this.group.add(g);

    const key = this._key(cx, cz);
    this.chunks.set(key, { cx, cz, group: g });
  }
}
