// Точка входа vendor-бандла Three.js. Файл не исполняется сам по себе:
// scripts/build.mjs собирает его esbuild'ом в IIFE `three_module_exports`
// и подставляет в начало главного бандла, откуда игровой код берёт классы
// (голые имена — через const-деструктуризацию в build.mjs, и T = three_module_exports).
export * from 'three';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
