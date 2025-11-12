import * as THREE from "three";
import { GLTFLoader, RGBELoader } from "three/examples/jsm/Addons.js";
import { gsap } from "gsap";

//  SCENE SETUP
const scene = new THREE.Scene();

// Camera Setup
const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.z = 8;
scene.add(camera);

// RENDERER SETUP
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("#herocanvas"),
  antialias: true,
  alpha: true,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputEncoding = THREE.sRGBEncoding;

//  ENVIRONMENT LIGHTING (HDRI)
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

//  MODEL + ENVIRONMENT LOAD
let model = null;

const hdrLoader = new RGBELoader();
const gltfLoader = new GLTFLoader();

hdrLoader.load(
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_03_1k.hdr",
  (texture) => {
    const envMap = pmremGenerator.fromEquirectangular(texture).texture;
    scene.environment = envMap;
    texture.dispose();
    pmremGenerator.dispose();

    gltfLoader.load(
      "/models/pro.glb",
      (gltf) => {
        model = gltf.scene;
        scene.add(model);

        // Center the model
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);

        // GSAP Camera Intro Animation
        gsap.to(camera.position, {
          z: window.innerWidth > 600 ? 17 : 20,
          duration: 3,
          delay: 1,
          ease: "circ.out",
        });

        // Start idle rotation after load
        startIdleRotation();
      },
      undefined,
      (error) => console.error("GLTF Load Error:", error)
    );
  }
);

//  INTERACTIVITY
let idleTween = null;
let idleTimer = null;
const IDLE_DELAY = 2000;

function onMouseMove(e) {
  if (!model) return;

  const rotY = (e.clientX / window.innerWidth - 0.5) * Math.PI * 0.3;
  const rotX = (e.clientY / window.innerHeight - 0.5) * Math.PI * 0.3;

  if (idleTween) {
    idleTween.kill();
    idleTween = null;
  }

  gsap.to(model.rotation, {
    x: rotX,
    y: rotY,
    duration: 0.3,
    ease: "power2.out",
  });

  resetIdleTimer();
}

function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(startIdleRotation, IDLE_DELAY);
}

function startIdleRotation() {
  if (!model) return;
  idleTween = gsap.to(model.rotation, {
    y: "+=" + Math.PI * 2,
    duration: 20,
    ease: "none",
    repeat: -1,
  });
}

window.addEventListener("mousemove", onMouseMove);

// RESPONSIVE HANDLING
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener("resize", onResize);


// ANIMATION LOOP
const clock = new THREE.Clock();

function animate() {
  const delta = clock.getDelta();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
