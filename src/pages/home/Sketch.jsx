// Sketch.jsx
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { button, useControls } from "leva";
import vertex from "../shaders/vertex.glsl?raw";
import fragment from "../shaders/fragment.glsl?raw";
import videoSrc from "../../assets/bg4.mp4";
import rippleSrc from "../../assets/ripple.png";
import bigillaFontSrc from "../../assets/fonts/Bigilla.otf?url";

const WAVE_COUNT = 100;
const TITLE_MAX_FONT_SIZE = 64;
const TITLE_WIDTH_RATIO = 0.82;
const TITLE_PIXEL_RATIO = 2;
const TITLE_COPY = {
  eyebrow: "CREATIVE",
  heading: "FRONTEND DEVELOPER",
};

const Sketch = () => {
  const meshRef = useRef();
  const waveIndex = useRef(0);
  const lastPointer = useRef(new THREE.Vector2(999, 999));
  const pointer = useRef(new THREE.Vector2(999, 999));
  const displacementTarget = useRef(null);
  const fontLoadPromise = useRef(null);

  const { camera, gl, viewport, size } = useThree();
  const rippleControls = useControls("Ripple", {
    displacementStrength: { value: 0.073, min: 0, max: 0.2, step: 0.001 },
    startScale: { value: 0.380, min: 0.2, max: 5, step: 0.01 },
    fade: { value: 0.950, min: 0.85, max: 0.995, step: 0.001 },
    rotationSpeed: { value: 0.014, min: 0, max: 0.1, step: 0.001 },
    scaleDamping: { value: 0.912, min: 0.9, max: 1, step: 0.001 },
    scaleGrowth: { value: 0.161, min: 0, max: 0.5, step: 0.001 },
    spawnDistance: { value: 0.013, min: 0.001, max: 0.08, step: 0.001 },
  });
  const videoControls = useControls("Video", {
    tintColor: "#2daeff",
    tintStrength: { value: 0.52, min: 0, max: 1, step: 0.01 },
  });
  useControls("Preset", {
    copySettings: button(() => {
      const settings = {
        ripple: rippleControls,
        video: videoControls,
      };
      const preset = JSON.stringify(settings, null, 2);

      navigator.clipboard?.writeText(preset).catch(() => {
        console.info(preset);
      });
    }),
  });

  const uniforms = useMemo(
    () => ({
      uTexture: { value: null },
      uDisplacement: { value: null },
      uTitleTexture: { value: null },
      uVideoResolution: { value: new THREE.Vector2(1, 1) },
      uPlaneResolution: { value: new THREE.Vector2(1, 1) },
      winResolution: { value: new THREE.Vector2(1, 1) },
      uDisplacementStrength: { value: 0.073 },
      uTintColor: { value: new THREE.Color("#3ca3e1") },
      uTintStrength: { value: 0.320 },
    }),
    []
  );

  const waveSetup = useMemo(() => {
    const scene = new THREE.Scene();
    const waves = [];
    const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);

    return { scene, waves, geometry };
  }, []);

  useEffect(() => {
    uniforms.uPlaneResolution.value.set(viewport.width, viewport.height);
    uniforms.winResolution.value.set(size.width, size.height).multiplyScalar(Math.min(window.devicePixelRatio, 2));
  }, [size.height, size.width, uniforms, viewport.height, viewport.width]);

  useEffect(() => {
    uniforms.uDisplacementStrength.value = rippleControls.displacementStrength;
    uniforms.uTintColor.value.set(videoControls.tintColor);
    uniforms.uTintStrength.value = videoControls.tintStrength;
  }, [
    rippleControls.displacementStrength,
    uniforms,
    videoControls.tintColor,
    videoControls.tintStrength,
  ]);

  useEffect(() => {
    const video = document.createElement("video");
    video.src = videoSrc;
    video.muted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;

    const handleMetadata = () => {
      uniforms.uVideoResolution.value.set(video.videoWidth || 1, video.videoHeight || 1);
    };

    video.addEventListener("loadedmetadata", handleMetadata);
    uniforms.uTexture.value = texture;
    video.play().catch(() => {});

    return () => {
      video.removeEventListener("loadedmetadata", handleMetadata);
      video.pause();
      video.removeAttribute("src");
      video.load();
      texture.dispose();
    };
  }, [uniforms]);

  useEffect(() => {
    if (!fontLoadPromise.current) {
      const fontPromises = [];

      if ("FontFace" in window) {
        const bigillaFont = new FontFace("Bigilla", `url(${bigillaFontSrc})`);

        fontPromises.push(
          bigillaFont
            .load()
            .then((loadedFont) => {
              document.fonts.add(loadedFont);
            })
            .catch(() => {})
        );
      }

      if (document.fonts?.load) {
        fontPromises.push(document.fonts.load(`${TITLE_MAX_FONT_SIZE}px Bigilla`).catch(() => {}));
        fontPromises.push(
          document.fonts
            .load(`700 ${TITLE_MAX_FONT_SIZE}px Montserrat`)
            .catch(() => {})
        );
      }

      fontLoadPromise.current = Promise.all(fontPromises);
    }

    let isActive = true;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, TITLE_PIXEL_RATIO);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let titleTexture = null;

    if (!context) {
      return () => {
        isActive = false;
      };
    }

    canvas.width = Math.max(1, Math.round(size.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(size.height * pixelRatio));

    titleTexture = new THREE.CanvasTexture(canvas);
    titleTexture.minFilter = THREE.LinearFilter;
    titleTexture.magFilter = THREE.LinearFilter;
    titleTexture.generateMipmaps = false;
    titleTexture.colorSpace = THREE.SRGBColorSpace;
    uniforms.uTitleTexture.value = titleTexture;

    const drawTitleTexture = () => {
      if (!isActive) {
        return;
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, size.width, size.height);
      context.fillStyle = "#ffffff";
      context.textAlign = "center";
      context.textBaseline = "middle";

      context.font = `${TITLE_MAX_FONT_SIZE}px Bigilla`;
      const eyebrowWidth = context.measureText(TITLE_COPY.eyebrow).width;
      context.font = `700 ${TITLE_MAX_FONT_SIZE}px Montserrat`;
      const headingWidth = context.measureText(TITLE_COPY.heading).width;
      const maxWidth = Math.max(1, size.width * TITLE_WIDTH_RATIO);
      const titleScale = Math.min(1, maxWidth / Math.max(eyebrowWidth, headingWidth, 1));
      const fontSize = Math.max(1, Math.floor(TITLE_MAX_FONT_SIZE * titleScale));
      const centerX = size.width / 2;
      const centerY = size.height / 2;
      const lineOffset = fontSize * 0.58;

      context.font = `${fontSize}px Bigilla`;
      context.fillText(TITLE_COPY.eyebrow, centerX, centerY - lineOffset);

      context.font = `700 ${fontSize}px Montserrat`;
      context.fillText(TITLE_COPY.heading, centerX, centerY + lineOffset);

      titleTexture.needsUpdate = true;
    };

    fontLoadPromise.current.then(drawTitleTexture);

    return () => {
      isActive = false;

      if (titleTexture) {
        if (uniforms.uTitleTexture.value === titleTexture) {
          uniforms.uTitleTexture.value = null;
        }

        titleTexture.dispose();
      }
    };
  }, [size.height, size.width, uniforms]);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const rippleTexture = loader.load(rippleSrc);
    rippleTexture.minFilter = THREE.LinearFilter;
    rippleTexture.magFilter = THREE.LinearFilter;
    rippleTexture.wrapS = THREE.ClampToEdgeWrapping;
    rippleTexture.wrapT = THREE.ClampToEdgeWrapping;
    rippleTexture.colorSpace = THREE.SRGBColorSpace;

    for (let index = 0; index < WAVE_COUNT; index += 1) {
      const material = new THREE.MeshBasicMaterial({
        map: rippleTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
      });

      const wave = new THREE.Mesh(waveSetup.geometry, material);
      wave.rotation.z = Math.random() * Math.PI * 2;
      wave.visible = false;
      waveSetup.scene.add(wave);
      waveSetup.waves.push(wave);
    }

    return () => {
      waveSetup.waves.forEach((wave) => {
        wave.material.dispose();
        waveSetup.scene.remove(wave);
      });
      waveSetup.waves.length = 0;
      rippleTexture.dispose();
      waveSetup.geometry.dispose();
    };
  }, [waveSetup]);

  useEffect(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    });

    displacementTarget.current = target;
    uniforms.uDisplacement.value = target.texture;

    return () => {
      target.dispose();
    };
  }, [size.height, size.width, uniforms]);

  const setWave = (position) => {
    const wave = waveSetup.waves[waveIndex.current];

    if (!wave) {
      return;
    }

    wave.position.set(position.x, position.y, 0);
    wave.rotation.z = Math.random() * Math.PI * 2;
    wave.material.opacity = 1;
    wave.scale.setScalar(rippleControls.startScale);
    wave.visible = true;

    waveIndex.current = (waveIndex.current + 1) % WAVE_COUNT;
  };

  useFrame(() => {
    if (!displacementTarget.current) {
      return;
    }

    if (pointer.current.distanceTo(lastPointer.current) > rippleControls.spawnDistance) {
      setWave(pointer.current);
      lastPointer.current.copy(pointer.current);
    }

    waveSetup.waves.forEach((wave) => {
      if (!wave.visible) {
        return;
      }

      wave.rotation.z += rippleControls.rotationSpeed;
      wave.material.opacity *= rippleControls.fade;
      wave.scale.x = wave.scale.x * rippleControls.scaleDamping + rippleControls.scaleGrowth;
      wave.scale.y = wave.scale.y * rippleControls.scaleDamping + rippleControls.scaleGrowth;

      if (wave.material.opacity < 0.01) {
        wave.visible = false;
      }
    });

    const previousTarget = gl.getRenderTarget();
    const previousClearColor = new THREE.Color();
    gl.getClearColor(previousClearColor);
    const previousClearAlpha = gl.getClearAlpha();

    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(displacementTarget.current);
    gl.clear();
    gl.render(waveSetup.scene, camera);
    gl.setRenderTarget(previousTarget);
    gl.setClearColor(previousClearColor, previousClearAlpha);

    uniforms.uDisplacement.value = displacementTarget.current.texture;
  });

  const handlePointerMove = (event) => {
    pointer.current.set(
      (event.pointer.x * viewport.width) / 2,
      (event.pointer.y * viewport.height) / 2
    );
  };

  const handlePointerOut = () => {
    pointer.current.set(999, 999);
    lastPointer.current.set(999, 999);
  };

  return (
    <mesh
      ref={meshRef}
      scale={[viewport.width, viewport.height, 1]}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
    >
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
};

export default Sketch;
