// Laster fotograferte teksturer, møbelmodeller og lysbildet, og bygger lokalet på nytt med dem.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { updateVisibility } from './camera.js';
import { clearTints, rebuildLook } from './decor.js';
import { buildFixed } from './fixed.js';
import { ASSETS, models, applyPhoto } from './models.js';
import { renderer, scene, materials, fixedGroup, guideGroup, emptyGroup } from './stage.js';
import { rebuildTables } from './tables.js';

export async function loadAssets() {
  const jobs = [];
  const textureLoader = new THREE.TextureLoader();
  const photo = async (name, kinds, { rotate = false, repeat = 1 } = {}) => {
    const maps = {};
    await Promise.all(kinds.map(async (kind) => {
      const texture = await textureLoader.loadAsync(`${ASSETS}t/${name}_${kind}.jpg`);
      if (kind === 'diff') texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat, repeat);
      if (rotate) texture.rotation = Math.PI / 2; // bordene i bildet ligger vannrett
      texture.anisotropy = 8;
      maps[kind] = texture;
    }));
    return maps;
  };
  const all = ['diff', 'nor', 'rough'];
  jobs.push(photo('weathered_brown_planks', all).then((maps) => applyPhoto(materials.floor, maps, 0.8)));
  jobs.push(photo('wood_floor_worn', all, { rotate: true }).then((maps) => applyPhoto(materials.wall, maps)));
  jobs.push(photo('rough_linen', ['nor', 'rough'], { repeat: 3 }).then((maps) => applyPhoto(materials.cloth, maps)));

  const gltfLoader = new GLTFLoader();
  for (const key of ['sofa', 'green', 'arm', 'table', 'cabinet']) {
    jobs.push(gltfLoader.loadAsync(`${ASSETS}m/${key}/model.gltf`).then((result) => {
      result.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.userData.model = true;
        o.castShadow = true;
        o.receiveShadow = true;
      });
      models[key] = result.scene;
    }));
  }

  // Et fotografert loft gir speilinger og omgivelseslys. Lysstyrken justeres til
  // samme nivå som det tegnede rommet, så resten av lyssettingen fortsatt passer.
  jobs.push(new RGBELoader().setDataType(THREE.FloatType).loadAsync(`${ASSETS}env.hdr`).then((texture) => {
    const data = texture.image.data;
    let sum = 0;
    let count = 0;
    for (let i = 0; i + 2 < data.length; i += 4 * 53) {
      sum += Math.min(4, 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      count++;
    }
    const gain = 0.4 / Math.max(1e-4, sum / Math.max(1, count));
    for (let i = 0; i + 2 < data.length; i += 4) {
      data[i] = Math.min(40, data[i] * gain);
      data[i + 1] = Math.min(40, data[i + 1] * gain);
      data[i + 2] = Math.min(40, data[i + 2] * gain);
    }
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;
    if (renderer.stub) return;
    const generator = new THREE.PMREMGenerator(renderer);
    scene.environment = generator.fromEquirectangular(texture).texture;
    generator.dispose();
    texture.dispose();
  }));

  const results = await Promise.allSettled(jobs);
  for (const result of results) if (result.status === 'rejected') console.warn('Kunne ikke laste en fil:', result.reason);
  emptyGroup(fixedGroup);
  emptyGroup(guideGroup);
  buildFixed();
  clearTints();
  rebuildTables();
  rebuildLook();
  updateVisibility();
}
