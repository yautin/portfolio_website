import { AdditiveBlending } from 'three';

// Only the near side of the central turn catches the highlight. Use the
// tilted molecular axis and view ray so the colour follows the orbit camera.
const vertexShader = `
  varying float role, nearSide, litTurn;
  varying vec3 N, E;
  #ifdef TRACE_RAIL
    attribute float roleId;
  #endif
  void main() {
    vec3 p = position, n = normal;
    role = 0.;
    #ifdef USE_INSTANCING
      p = (instanceMatrix * vec4(p, 1.)).xyz;
      n = transpose(inverse(mat3(instanceMatrix))) * n;
    #endif
    #ifdef TRACE_RAIL
      role = roleId;
    #endif
    vec3 world = (modelMatrix * vec4(p, 1.)).xyz;
    vec3 radial = mat3(modelMatrix) * vec3(p.x, 0., p.z);
    vec3 viewRay = normalize(cameraPosition - world);
    nearSide = smoothstep(-.85, .95, dot(radial, viewRay));
    float band = (p.y - .65) / 2.15;
    litTurn = exp(-band * band) * nearSide * nearSide * nearSide;
    vec4 eye = viewMatrix * vec4(world, 1.);
    N = normalMatrix * n;
    E = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

const fragmentShader = `
  uniform float part;
  varying float role, nearSide, litTurn;
  varying vec3 N, E;
  void main() {
    float f = nearSide, k = litTurn;
    vec3 n = normalize(N);
    float face = max(0., dot(n, normalize(E)));
    vec3 ink = mix(vec3(.34, .19, .65), vec3(.06, .75, .85), smoothstep(.12, .90, f));
    float cover, hot;
    if (part < .5) {
      bool edge = role < .5, facet = role > 2.5;
      cover = edge ? .57 + .18*f + .23*k : .19 + .33*f + .37*k;
      if (facet) cover = .16 + .23*f + .51*k*max(.18, dot(n, normalize(vec3(-.43, .59, .68))));
      hot = (edge ? .09 : .04) + .12*f + k*(edge ? .49 : .32);
      cover *= .78 + .22*face;
    } else if (part < 1.5) {
      cover = (.16 + .22*f + .06*k)*(.75 + .25*face);
      hot = .05 + .16*f;
    } else {
      float rim = pow(1. - face, 1.7);
      cover = (.035 + .22*rim)*(.46 + .54*f);
      hot = .05 + .16*k;
    }
    gl_FragColor = vec4(mix(ink, vec3(.84, .99, 1.), hot), cover);
    #include <colorspace_fragment>
  }
`;

export function helixInk(part) {
  return {
    name: `Specimen ${part}`,
    defines: part === 'rail' ? { TRACE_RAIL: 1 } : {},
    uniforms: { part: { value: { rail: 0, rung: 1, joint: 2 }[part] } },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    vertexShader,
    fragmentShader,
  };
}
