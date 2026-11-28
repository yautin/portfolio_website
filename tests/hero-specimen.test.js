import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import * as THREE from 'three';

import * as geometry from '../src/components/HeroModels/helixGeometry.js';

function close(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}, got ${actual}`);
}

// Positive rotation about +Y takes +X towards -Z.
function yaw(a, b) {
  return Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z);
}

test('twenty thin instanced rungs terminate at the centres of forty unscaled joints', () => {
  const tracks = geometry.createHelixTracks();
  const rungs = new THREE.InstancedMesh(new THREE.CylinderGeometry(...geometry.rungArgs), undefined, 20);
  const joints = new THREE.InstancedMesh(new THREE.SphereGeometry(...geometry.jointArgs), undefined, 40);
  geometry.positionHelixInstances(tracks, rungs, joints);
  const { radiusTop, radiusBottom, radialSegments, height } = rungs.geometry.parameters;
  assert.deepEqual([radiusTop, radiusBottom, radialSegments, height], [0.035, 0.035, 10, 1]);
  const { radius, widthSegments, heightSegments } = joints.geometry.parameters;
  assert.deepEqual([radius, widthSegments, heightSegments], [0.14, 12, 10]);
  const bar = new THREE.Matrix4(), sphere = new THREE.Matrix4();
  for (let i = 0; i < rungs.count; i++) {
    rungs.getMatrixAt(i, bar);
    close(new THREE.Vector3().setFromMatrixColumn(bar, 0).length(), 1);
    close(new THREE.Vector3().setFromMatrixColumn(bar, 2).length(), 1);
    tracks.forEach((track, side) => {
      const endpoint = new THREE.Vector3(0, side - 0.5, 0).applyMatrix4(bar);
      joints.getMatrixAt(2 * i + side, sphere);
      close(endpoint.distanceTo(track[i]), 0);
      close(new THREE.Vector3().setFromMatrixPosition(sphere).distanceTo(endpoint), 0);
      close(new THREE.Vector3().setFromMatrixScale(sphere).distanceTo(new THREE.Vector3(1, 1, 1)), 0);
    });
  }
});

test('rail, rung and joint inks use the approved holographic shader and blending', async () => {
  const { helixInk } = await import('../src/components/HeroModels/helixMaterial.js');
  // Fingerprints of the approved shader pair, excluding comments/formatting.
  // This catches changes to depth response, facet highlights, rim and palette
  // without importing the review harness or relying on GPU-specific pixels.
  const fingerprint = source => createHash('sha256')
    .update(source.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '')).digest('hex');
  for (const [id, part] of ['rail', 'rung', 'joint'].entries()) {
    const ink = new THREE.ShaderMaterial(helixInk(part));
    assert.deepEqual(ink.defines, id === 0 ? { TRACE_RAIL: 1 } : {});
    assert.deepEqual(ink.uniforms, { part: { value: id } });
    assert.equal(ink.transparent, true);
    assert.equal(ink.blending, THREE.AdditiveBlending);
    assert.equal(ink.depthWrite, false);
    assert.equal(ink.toneMapped, false);
    assert.equal(fingerprint(ink.vertexShader), '60a2a045784ca686324bef3c53dc9b481862deebfc4e65f2209dac1bf87a107a');
    assert.equal(fingerprint(ink.fragmentShader), '7d49ba55546d26322070c5918efb9228952ef0df8164f4dd07ceee0143371a50');
  }
});

test('wide B-DNA has the approved radius, axial envelope, handedness and stagger', () => {
  const tracks = geometry.createHelixTracks();
  assert.deepEqual(tracks.map(track => track.length), [20, 20]);
  const [a, b] = tracks;
  const rise = 9.2 / 19.8;
  close(yaw(new THREE.Vector3(1, 0, 0), a[0]), THREE.MathUtils.degToRad(18));
  close(a[0].y, -4.6);
  close(b.at(-1).y, 4.6);
  for (const track of tracks) {
    track.forEach((point, i) => {
      close(Math.hypot(point.x, point.z), 1.25);
      if (i > 0) {
        close(yaw(track[i - 1], point), 2 * Math.PI / 10.5);
        close(point.y - track[i - 1].y, rise);
      }
    });
  }
  a.forEach((point, i) => {
    close(yaw(point, b[i]), THREE.MathUtils.degToRad(144));
    close(b[i].y - point.y, 0.8 * rise);
  });
});

test('each rail has three open strokes and a faceted junction at every half-step', () => {
  for (const track of geometry.createHelixTracks()) {
    const { attributes: { position, normal, roleId }, index } = geometry.createRailBuffers(track);
    // Three octagonal tubes sampled 16 times per interval, then 19 octahedra.
    const spans = track.length - 1, sides = 8, rings = 16 * spans + 1;
    const strokeVertices = sides * rings;
    assert.equal(position.count, 3 * strokeVertices + spans * 24);
    assert.equal(normal.count, position.count);
    assert.equal(roleId.count, position.count);
    const point = i => new THREE.Vector3().fromBufferAttribute(position, i);
    const centre = (role, ring) => point(role * strokeVertices + ring * sides)
      .lerp(point(role * strokeVertices + ring * sides + 4), 0.5);
    const diameters = [0.064, 0.042, 0.054];
    for (let i = 0; i < spans; i++) {
      const middle = 16 * i + 8;
      // Forks part at each rung and rejoin on the glint, not on the edge trace.
      assert.ok(centre(1, 16 * i).distanceTo(centre(2, 16 * i)) > 0.05);
      close(centre(1, middle).distanceTo(centre(2, middle)), 0);
      assert.ok(centre(0, middle).distanceTo(centre(1, middle)) > 0.25);
      const glint = new THREE.Vector3();
      for (let j = 0; j < 24; j++) glint.add(point(3 * strokeVertices + 24 * i + j));
      close(glint.divideScalar(24).distanceTo(centre(1, middle)), 0);
      diameters.forEach((d, role) => {
        const j = role * strokeVertices + middle * sides;
        close(point(j).distanceTo(point(j + 4)), d);
      });
    }
    // A sheet spanning the fork would draw across the transparent negative space.
    const indices = index.array;
    assert.equal(indices.length, 3 * (rings - 1) * sides * 6 + spans * 24);
    for (let i = 0; i < indices.length; i += 3) {
      const role = roleId.getX(indices[i]);
      assert.equal(role, Math.min(3, Math.floor(indices[i] / strokeVertices)));
      assert.equal(roleId.getX(indices[i + 1]), role);
      assert.equal(roleId.getX(indices[i + 2]), role);
    }
  }
});
