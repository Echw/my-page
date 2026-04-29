uniform sampler2D uTexture;
uniform sampler2D uBrush;
uniform vec2 uMouse;
uniform vec2 uResolution;
uniform float uImpulse;
uniform float uBrushSize;
uniform float uDissipation;
uniform float uAspect;

varying vec2 vUv;

void main() {
  vec2 texel = 1.0 / uResolution;
  float center = texture2D(uTexture, vUv).r;
  float left = texture2D(uTexture, vUv - vec2(texel.x, 0.0)).r;
  float right = texture2D(uTexture, vUv + vec2(texel.x, 0.0)).r;
  float down = texture2D(uTexture, vUv - vec2(0.0, texel.y)).r;
  float up = texture2D(uTexture, vUv + vec2(0.0, texel.y)).r;

  float blurred = center * 0.64 + (left + right + down + up) * 0.09;
  float mask = blurred * uDissipation;

  vec2 brushOffset = vUv - uMouse;
  brushOffset.x *= uAspect;
  vec2 brushUv = brushOffset / max(uBrushSize, 0.0001) + 0.5;

  float inside = step(0.0, brushUv.x) * step(brushUv.x, 1.0) * step(0.0, brushUv.y) * step(brushUv.y, 1.0);
  float brush = texture2D(uBrush, brushUv).r * inside;
  mask = max(mask, brush * uImpulse);

  gl_FragColor = vec4(mask, 0.0, 0.0, 1.0);
}
