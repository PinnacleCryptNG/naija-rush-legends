import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from './vendor/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from './vendor/addons/libs/meshopt_decoder.module.js';

window.THREE = THREE;
window.GLTFLoader = GLTFLoader;
window.DRACOLoader = DRACOLoader;
window.MeshoptDecoder = MeshoptDecoder;

function loadScript(src) {
  return new Promise(function (resolve, reject) {
    var script = document.createElement('script');
    script.src = src;
    script.onload = function () { resolve(); };
    script.onerror = function () { reject(new Error(src)); };
    document.body.appendChild(script);
  });
}

var files = [
  'js/vendor/Tone.min.js',
  'js/legends.js',
  'js/storage.js',
  'js/audio.js',
  'js/ads.js',
  'js/draw.js',
  'js/scene.js',
  'js/game.js',
  'js/main.js'
];

loadScript(files[0]).then(function () {
  var chain = Promise.resolve();
  for (var i = 1; i < files.length; i++) {
    chain = chain.then(loadScript.bind(null, files[i]));
  }
  return chain;
}).catch(function (err) {
  var note = document.createElement('p');
  note.textContent = 'Naija Legends Rush could not start (' + err.message + ').';
  note.style.cssText = 'color:#fff;background:#06281a;padding:24px;font-family:sans-serif';
  document.body.appendChild(note);
});
