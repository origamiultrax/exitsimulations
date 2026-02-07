// npc_system.js
import * as THREE from "three";

const STATES = {
  WANDER: "WANDER",
  STARE: "STARE",
  FOLLOW: "FOLLOW",
  FLEE: "FLEE",
  VANISH: "VANISH"
};

export class NPCSystem {
  constructor(worldGroup) {
    this.world = worldGroup;
    this.npcs = [];
    this.tmp = new THREE.Vector3();

    this.geo = new THREE.SphereGeometry(0.65, 18, 18);
  }

  clear() {
    for (const n of this.npcs) n.mesh.removeFromParent();
    this.npcs.length = 0;
  }

  spawn(count, theme) {
    this.clear();

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL((theme.baseH + Math.random() * 0.25) % 1, 0.15, 0.35),
        roughness: 0.95,
        metalness: 0.0,
        emissive: new THREE.Color().setHSL((theme.baseH + 0.35) % 1, 0.55, 0.06),
        emissiveIntensity: 0.8 + Math.random() * 0.6
      });

      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.userData.kind = "npc";

      const npc = {
        mesh,
        state: STATES.WANDER,
        t: Math.random() * 10,
        speed: 0.6 + Math.random() * 0.9,
        radius: 4 + Math.random() * 18,
        center: new THREE.Vector3(
          (Math.random() * 2 - 1) * 60,
          2.0 + Math.random() * 3.5,
          (Math.random() * 2 - 1) * 60
        ),
        phase: Math.random() * Math.PI * 2,
        stateTimer: 1.2 + Math.random() * 3.2
      };

      mesh.position.copy(npc.center).add(new THREE.Vector3(npc.radius, 0, 0));
      this.world.add(mesh);
      this.npcs.push(npc);
    }
  }

  // call when the player interacts with an NPC
  onInteract(npc, dreamLevel) {
    npc.mesh.material.emissiveIntensity *= 1.6;
    npc.mesh.scale.multiplyScalar(1.08);

    // Interaction causes a brief flee or vanish
    if (dreamLevel >= 8 && Math.random() < 0.22) {
      npc.state = STATES.VANISH;
      npc.stateTimer = 0.35;
    } else {
      npc.state = STATES.FLEE;
      npc.stateTimer = 1.2 + Math.random();
    }
  }

  update(dt, time, playerPos, dreamLevel) {
    for (const npc of this.npcs) {
      npc.t += dt;

      npc.stateTimer -= dt;
      if (npc.stateTimer <= 0) {
        npc.stateTimer = 1.0 + Math.random() * 3.0;

        // Dream-level makes them more intent
        const pStare = THREE.MathUtils.lerp(0.10, 0.30, dreamLevel / 12);
        const pFollow = THREE.MathUtils.lerp(0.05, 0.28, dreamLevel / 12);

        const r = Math.random();
        if (r < pFollow) npc.state = STATES.FOLLOW;
        else if (r < pFollow + pStare) npc.state = STATES.STARE;
        else npc.state = STATES.WANDER;
      }

      // Floaty motion baseline (atmosphere > detail)
      const bob = Math.sin(time * (0.9 + npc.speed * 0.2) + npc.phase) * 0.35;

      if (npc.state === STATES.WANDER) {
        const ph = npc.phase + time * npc.speed;
        npc.mesh.position.set(
          npc.center.x + Math.cos(ph) * npc.radius,
          npc.center.y + bob,
          npc.center.z + Math.sin(ph) * npc.radius
        );
      }

      if (npc.state === STATES.STARE) {
        // slowly drift closer but keep some orbit
        this.tmp.copy(playerPos).sub(npc.mesh.position);
        this.tmp.y = 0;
        this.tmp.normalize();
        npc.mesh.position.addScaledVector(this.tmp, dt * 0.6);
        npc.mesh.position.y = npc.center.y + bob;
      }

      if (npc.state === STATES.FOLLOW) {
        this.tmp.copy(playerPos).sub(npc.mesh.position);
        this.tmp.y = 0;
        const dist = this.tmp.length();
        if (dist > 0.001) this.tmp.multiplyScalar(1 / dist);

        const followSpeed = THREE.MathUtils.lerp(0.7, 1.6, dreamLevel / 12);
        npc.mesh.position.addScaledVector(this.tmp, dt * followSpeed);
        npc.mesh.position.y = npc.center.y + bob;

        // keep them from sitting directly on you
        if (dist < 2.0) npc.mesh.position.addScaledVector(this.tmp, -dt * 1.8);
      }

      if (npc.state === STATES.FLEE) {
        this.tmp.copy(npc.mesh.position).sub(playerPos);
        this.tmp.y = 0;
        this.tmp.normalize();
        npc.mesh.position.addScaledVector(this.tmp, dt * 2.2);
        npc.mesh.position.y = npc.center.y + bob;
      }

      if (npc.state === STATES.VANISH) {
        npc.mesh.scale.lerp(new THREE.Vector3(0.01, 0.01, 0.01), 1 - Math.pow(0.001, dt));
        npc.mesh.material.opacity = 0.0; // not transparent unless you enable it; scale is the main effect
        if (npc.stateTimer <= 0) {
          // respawn elsewhere
          npc.mesh.scale.set(1, 1, 1);
          npc.center.set((Math.random() * 2 - 1) * 60, 2.0 + Math.random() * 3.5, (Math.random() * 2 - 1) * 60);
          npc.radius = 4 + Math.random() * 18;
          npc.phase = Math.random() * Math.PI * 2;
          npc.state = STATES.WANDER;
          npc.stateTimer = 2.0 + Math.random() * 2.0;
        }
      }

      npc.mesh.lookAt(playerPos.x, npc.mesh.position.y, playerPos.z);
    }
  }
}
