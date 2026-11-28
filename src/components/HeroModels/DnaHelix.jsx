import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useMediaQuery } from 'react-responsive';
import { createHelixTracks, createRailBuffers, jointArgs, positionHelixInstances, rungArgs } from './helixGeometry.js';
import { helixInk } from './helixMaterial.js';

export default function DnaHelix({ still = false }) {
  const group = useRef(null), rungs = useRef(null), joints = useRef(null);
  const compact = useMediaQuery({ query: '(max-width: 599px)' });
  const { tracks, rails, inks } = useMemo(() => {
    const tracks = createHelixTracks();
    return {
      tracks,
      rails: tracks.map(createRailBuffers),
      inks: { rail: helixInk('rail'), rung: helixInk('rung'), joint: helixInk('joint') },
    };
  }, []);
  const count = tracks[0].length;

  // R3F owns and disposes the meshes, geometries and materials. Set only the
  // static instance transforms here; a StrictMode effect replay is idempotent.
  useLayoutEffect(() => {
    positionHelixInstances(tracks, rungs.current, joints.current);
  }, [tracks]);

  useFrame((_, delta) => {
    if (!still && group.current) group.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={group} rotation-z={0.3}>
      <group name="B-DNA specimen" scale={compact ? 0.95 : 1} position-y={compact ? 0.22 : 0}>
        {rails.map((buffers, side) => (
          <mesh key={side} name={`Open trace ${side}`}>
            <bufferGeometry {...buffers} />
            <shaderMaterial {...inks.rail} />
          </mesh>
        ))}
        <instancedMesh ref={rungs} name="Specimen simple rungs" args={[null, null, count]}>
          <cylinderGeometry args={rungArgs} />
          <shaderMaterial {...inks.rung} />
        </instancedMesh>
        <instancedMesh ref={joints} name="Specimen joints" args={[null, null, 2 * count]}>
          <sphereGeometry args={jointArgs} />
          <shaderMaterial {...inks.joint} />
        </instancedMesh>
      </group>
    </group>
  );
}
