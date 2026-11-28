import * as THREE from 'three';

export const rungArgs = Object.freeze([0.035, 0.035, 1, 10]);
export const jointArgs = Object.freeze([0.14, 12, 10]);

// Stretch only the unit cylinder's Y axis from one attachment to the other.
export function positionHelixInstances([a, b], rungs, joints) {
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const pose = new THREE.Object3D();
  for (let i = 0; i < a.length; i++) {
    dir.subVectors(b[i], a[i]);
    pose.position.addVectors(a[i], b[i]).multiplyScalar(0.5);
    pose.scale.set(1, dir.length(), 1);
    pose.quaternion.setFromUnitVectors(up, dir.normalize());
    pose.updateMatrix();
    rungs.setMatrixAt(i, pose.matrix);

    pose.scale.setScalar(1);
    pose.quaternion.identity();
    for (const [side, track] of [a, b].entries()) {
      pose.position.copy(track[i]);
      pose.updateMatrix();
      joints.setMatrixAt(2 * i + side, pose.matrix);
    }
  }
  for (const mesh of [rungs, joints]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
}

// Stylised model-space dimensions, not atom coordinates. Widen the track
// radius independently of the axial rise, rung thickness and rail profile.
export function createHelixTracks() {
  const count = 20, radius = 1.25, height = 9.2, stagger = 0.8, perTurn = 10.5;
  return [0, 1].map(side => Array.from({ length: count }, (_, i) => {
    const angle = THREE.MathUtils.degToRad(18 + 144 * side) + i * 2 * Math.PI / perTurn;
    const y = height * ((i + side * stagger) / (count - 1 + stagger) - 0.5);
    return new THREE.Vector3(radius * Math.cos(angle), y, -radius * Math.sin(angle));
  }));
}

// One indexed geometry per strand. There is intentionally no surface between
// the two inner traces: their openings remain transparent from every angle.
export function createRailBuffers(track) {
  const [first, next] = track, spans = track.length - 1;
  const start = Math.atan2(first.z, first.x), delta = Math.atan2(next.z, next.x) - start;
  const step = Math.atan2(Math.sin(delta), Math.cos(delta));
  const rise = next.y - first.y, radius = Math.hypot(first.x, first.z);
  const positions = [], normals = [], roles = [], indices = [];
  const axis = new THREE.Vector3(), radial = new THREE.Vector3(), across = new THREE.Vector3();
  const centre = new THREE.Vector3(), tmp = new THREE.Vector3();

  function taper(s) {
    return 0.22 + 0.78 * Math.min(1, s * 2.8, (spans - s) * 2.8);
  }

  // Update the moving strand frame as well as the selected trace centre.
  function point(s, role, out) {
    const angle = start + s * step, c = Math.cos(angle), z = Math.sin(angle);
    radial.set(c, 0, z);
    axis.set(-radius * step * z, rise, radius * step * c).normalize();
    across.crossVectors(axis, radial).normalize();
    centre.set(radius * c, first.y + s * rise, radius * z);
    const opening = 2 * Math.abs((s - Math.floor(s)) - 0.5), t = taper(s);
    const lateral = role === 0 ? -0.235 : 0.035 + (role === 1 ? -0.145 : 0.145) * opening;
    return out.copy(centre).addScaledVector(across, t * lateral)
      .addScaledVector(radial, t * (role === 0 ? 0.025 : 0.065));
  }

  function vertex(p, n, role) {
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    roles.push(role);
  }

  const sides = 8, segments = spans * 16;
  const p = new THREE.Vector3(), ahead = new THREE.Vector3(), tangent = new THREE.Vector3();
  const side = new THREE.Vector3(), up = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [role, width] of [0.032, 0.021, 0.027].entries()) {
    const offset = roles.length;
    for (let i = 0; i <= segments; i++) {
      const s = i * spans / segments;
      point(Math.min(spans, s + 0.0005), role, ahead);
      point(Math.max(0, s - 0.0005), role, tangent);
      tangent.subVectors(ahead, tangent).normalize();
      point(s, role, p);
      side.crossVectors(tangent, radial).normalize();
      up.crossVectors(side, tangent);
      const r = width * (0.72 + 0.28 * taper(s));
      for (let j = 0; j < sides; j++) {
        const theta = j * 2 * Math.PI / sides;
        n.copy(up).multiplyScalar(Math.cos(theta)).addScaledVector(side, Math.sin(theta));
        vertex(tmp.copy(p).addScaledVector(n, r), n, role);
        if (i < segments) {
          const a = offset + i * sides + j, b = offset + i * sides + (j + 1) % sides;
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
    }
  }

  // Flat-shaded elongated octahedra at the exact split/rejoin junctions.
  for (let i = 0; i < spans; i++) {
    point(i + 0.5, 1, p);
    const corners = [[axis, 0.084], [axis, -0.084], [radial, 0.055], [across, 0.064],
      [radial, -0.055], [across, -0.064]].map(([v, k]) => p.clone().addScaledVector(v, k));
    for (let j = 0; j < 4; j++) {
      const left = 2 + j, right = 2 + (j + 1) % 4;
      for (const face of [[0, left, right], [1, right, left]]) {
        const [a, b, c] = face.map(k => corners[k]);
        n.subVectors(b, a).cross(tmp.subVectors(c, a)).normalize();
        const k = roles.length;
        for (const v of [a, b, c]) vertex(v, n, 3);
        indices.push(k, k + 1, k + 2);
      }
    }
  }

  return {
    attributes: {
      position: new THREE.Float32BufferAttribute(positions, 3),
      normal: new THREE.Float32BufferAttribute(normals, 3),
      roleId: new THREE.Float32BufferAttribute(roles, 1),
    },
    index: new THREE.Uint16BufferAttribute(indices, 1),
  };
}
