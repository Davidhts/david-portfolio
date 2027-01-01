/** Paradas del viaje. x = longitud + 60, y = latitud en Mercator (salen de scripts/mapa.py); z = suelo; d = distancia de la cámara; tilt = altura de la cámara en grados; yaw = giro. */
export const STOPS = [
  { x: 51.59, y: 48.212, z: 0.27, d: 30, tilt: 47, yaw: -10, name: { es: "Galicia", en: "Galicia" } },
  { x: -58.24, y: 36.252, z: 0.32, d: 19, tilt: 44, yaw: 9, name: { es: "Los Ángeles", en: "Los Angeles" } },
  { x: -55.14, y: 38.843, z: 0.52, d: 15, tilt: 40, yaw: -12, name: { es: "Las Vegas", en: "Las Vegas" } },
  { x: -39.13, y: 19.813, z: 1.18, d: 33, tilt: 45, yaw: 8, name: { es: "México", en: "Mexico" } },
  { x: -9.93, y: 18.82, z: 0.18, d: 17, tilt: 43, yaw: -8, name: { es: "República Dominicana", en: "Dominican Republic" } },
];
/** lo que dura cada vuelo, en segundos */
const FLY = [2.3, 1.5, 1.7, 1.7];
export const flight = (a: number, b: number) => { let t = 0; for (let i = Math.min(a, b); i < Math.max(a, b); i++) t += FLY[i]; return Math.min(t, 2.6) * (b < a ? 0.8 : 1); };
