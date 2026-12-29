// PS2 graphics chip: changes how everything is drawn, so it loads before the rest of the scene.
import { PS2 } from '../../shared/version.ts';

export const PS2_LINES = 448, PS2_PIXEL = 512 / (448 * 4 / 3); // games drew 512 by 448 pixels and the TV stretched that to 4:3, so each pixel is a little wider than tall
/** Writes a finished color the way the chip stored 16-bit pictures: add its own 4 by 4 dither pattern, then keep 5 of the 8 bits per channel. */
export const PS2_WRITE = `{
  const mat4 DIMX = mat4(-4.0, 2.0, -3.0, 3.0, 0.0, -2.0, 1.0, -1.0, -3.0, 3.0, -4.0, 2.0, 1.0, -1.0, 0.0, -2.0);
  ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
  gl_FragColor.rgb = floor(clamp(gl_FragColor.rgb * 255.0 + 0.5 + DIMX[cell.x][cell.y], 0.0, 255.0) / 8.0) / 31.0;
}`;
if (PS2) {
  const chunks = THREE.ShaderChunk as unknown as Record<string, string>, lib = THREE.ShaderLib as unknown as Record<string, { vertexShader: string; fragmentShader: string }>;
  const uses = (...names: string[]) => names.map(n => `#include <${n}>\n`).join('');
  chunks.encodings_fragment += PS2_WRITE;
  // Coarse polygons cut corners, so layers that nearly touch would cross. A garment with a NUDGE is sorted as if it were that many inches nearer; nothing moves on screen.
  chunks.project_vertex += `
    #ifdef NUDGE
      { // Round the far side of the neck the inner layers are the nearer ones, so there the order reverses
        vec3 eye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float side = clamp(4.0 * dot(normalize(transformed.xz + 1e-4), normalize(eye.xz)), -1.0, 1.0), by = NUDGE * mix(1.0, side, smoothstep(55.0, 57.0, transformed.y)); // from the collarbone up, in inches
        #ifdef WRAPS
          if (side < 0.0) by = mix(NUDGE, WRAPS * side, smoothstep(55.0, 57.0, transformed.y));
        #endif
        vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - by / length(mvPosition.xyz)), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
    #endif`;
  // Textures are at most 256 pixels and always read at that one size. With no smaller copies to fall back on, they shimmer at a distance.
  chunks.map_fragment = chunks.map_fragment.replace('texture2D( map, vUv )', 'textureLod( map, vUv, max( 0.0, ceil( log2( float( max( textureSize( map, 0 ).x, textureSize( map, 0 ).y ) ) / 256.0 ) ) ) )');
  // Light is worked out only at the corners of each polygon and blended across it. Everything but transparency and the floor's shadow is decided there.
  lib.physical.vertexShader = `varying vec3 vLight; varying vec3 vBack; varying vec3 vShine; uniform float roughness;
    ${uses('common', 'uv_pars_vertex', 'color_pars_vertex', 'skinning_pars_vertex', 'shadowmap_pars_vertex', 'lights_pars_begin')}
    void main() {
      ${uses('uv_vertex', 'color_vertex', 'beginnormal_vertex', 'skinbase_vertex', 'skinnormal_vertex', 'defaultnormal_vertex', 'begin_vertex', 'skinning_vertex', 'project_vertex', 'worldpos_vertex', 'shadowmap_vertex')}
      vec3 n = normalize(transformedNormal), eye = normalize(-mvPosition.xyz); float gloss = 1.0 - roughness;
      vLight = vBack = ambientLightColor; vShine = vec3(0.0);
      #if NUM_HEMI_LIGHTS > 0
        for (int i = 0; i < NUM_HEMI_LIGHTS; i++) { vLight += getHemisphereLightIrradiance(hemisphereLights[i], n); vBack += getHemisphereLightIrradiance(hemisphereLights[i], -n); }
      #endif
      #if NUM_DIR_LIGHTS > 0
        for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
          vec3 to = directionalLights[i].direction, tint = directionalLights[i].color; float facing = dot(n, to);
          vLight += tint * max(facing, 0.0); vBack += tint * max(-facing, 0.0);
          if (facing > 0.0) vShine += tint * gloss * gloss * pow(max(dot(n, normalize(to + eye)), 0.0), mix(4.0, 40.0, gloss));
        }
      #endif
      const float BRIGHTEST = 255.0 / 128.0; // the chip counts 128 as full brightness, so light can nearly double a texture
      vLight = min(vLight * RECIPROCAL_PI, BRIGHTEST); vBack = min(vBack * RECIPROCAL_PI, BRIGHTEST); vShine *= RECIPROCAL_PI * 0.5;
    }`;
  // Texture times light, straight in screen colors: consoles then did no gamma correction, which is why their shading falls off so hard
  lib.physical.fragmentShader = `uniform vec3 diffuse; uniform float opacity; uniform bool receiveShadow; varying vec3 vLight; varying vec3 vBack; varying vec3 vShine;
    ${uses('common', 'packing', 'uv_pars_fragment', 'map_pars_fragment', 'alphatest_pars_fragment', 'color_pars_fragment', 'shadowmap_pars_fragment', 'shadowmask_pars_fragment')}
    void main() {
      vec4 diffuseColor = vec4(diffuse, opacity);
      ${uses('map_fragment', 'color_fragment', 'alphatest_fragment')}
      #ifdef OPAQUE
        diffuseColor.a = 1.0;
      #endif
      const float SHADOW = 0.4;
      vec3 light = (gl_FrontFacing ? vLight : vBack) * mix(SHADOW, 1.0, getShadowMask());
      gl_FragColor = vec4(LinearTosRGB(vec4(diffuseColor.rgb, 1.0)).rgb * light + (gl_FrontFacing ? vShine : vec3(0.0)), diffuseColor.a);
      ${PS2_WRITE}
    }`;
}
