uniform sampler2D uTexture;
uniform sampler2D uDisplacement;
uniform sampler2D uTitleTexture;
uniform vec2 uVideoResolution;
uniform vec2 uPlaneResolution;
uniform vec2 winResolution;
uniform float uDisplacementStrength;
uniform vec3 uTintColor;
uniform float uTintStrength;

varying vec2 vUv;

const float PI = 3.141592653589793238;

vec2 coverUv(vec2 uv) {
  float planeAspect = uPlaneResolution.x / max(uPlaneResolution.y, 0.0001);
  float videoAspect = uVideoResolution.x / max(uVideoResolution.y, 0.0001);
  vec2 ratio = vec2(
    min(planeAspect / videoAspect, 1.0),
    min(videoAspect / planeAspect, 1.0)
  );

  return uv * ratio + (1.0 - ratio) * 0.5;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / winResolution.xy;
  vec4 displacement = texture2D(uDisplacement, screenUv);
  float theta = displacement.r * 2.0 * PI;
  vec2 direction = vec2(sin(theta), cos(theta));
  vec2 distortedUv = screenUv + direction * displacement.r * uDisplacementStrength;

  vec3 color = texture2D(uTexture, coverUv(distortedUv)).rgb;
  color = mix(color, color * uTintColor, uTintStrength);
  vec4 title = texture2D(uTitleTexture, distortedUv);
  color = mix(color, title.rgb, title.a);

  gl_FragColor = vec4(color, 1.0);
}
