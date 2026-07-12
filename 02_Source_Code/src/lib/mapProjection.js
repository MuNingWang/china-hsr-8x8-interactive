// Display-only projection for the supplied 1:10,000,000 standard-map JPG.
// The source map is a printed Lambert-style national map, not a georeferenced
// Web-Mercator tile. We therefore project WGS84 station coordinates into the
// image's pixel plane and let Leaflet CRS.Simple handle pan/zoom exactly.

export const MAP_IMAGE_WIDTH = 5965;
export const MAP_IMAGE_HEIGHT = 7382;
export const MAP_IMAGE_BOUNDS = [[0, 0], [MAP_IMAGE_HEIGHT, MAP_IMAGE_WIDTH]];
// CRS.Simple's vertical axis grows upward, while JPG pixel rows grow
// downward. Convert the image crop bounds once instead of compensating in
// every component.
export const MAP_VIEW_BOUNDS = [[MAP_IMAGE_HEIGHT - 5250, 70], [MAP_IMAGE_HEIGHT - 520, 5894]];

const DEG = Math.PI / 180;
const STANDARD_LATITUDE_1 = 25 * DEG;
const STANDARD_LATITUDE_2 = 47 * DEG;
const CENTRAL_MERIDIAN = 105 * DEG;
const LCC_N = Math.log(Math.cos(STANDARD_LATITUDE_1) / Math.cos(STANDARD_LATITUDE_2))
  / Math.log(Math.tan(Math.PI / 4 + STANDARD_LATITUDE_2 / 2) / Math.tan(Math.PI / 4 + STANDARD_LATITUDE_1 / 2));
const LCC_F = Math.cos(STANDARD_LATITUDE_1)
  * Math.pow(Math.tan(Math.PI / 4 + STANDARD_LATITUDE_1 / 2), LCC_N) / LCC_N;
const LCC_RHO_0 = LCC_F;

// Affine fit from manually read control labels on the unmodified JPG:
// 乌鲁木齐、西宁、兰州、成都、北京、上海、广州、海口、昆明、西安.
// Keeping the coefficients here makes future recalibration a data-only edit.
const AFFINE_X = [7169.91037072, -311.54470149, 3445.19629167];
const AFFINE_Y = [238.24610428, -6944.48299455, 7584.7243077];

// Smooth second-order correction from the first calibration pass. The
// second pass below is kept data-driven so the supplied JPG remains untouched.
const CALIBRATION_X = [-225.574216, 0.104728547, 0.0558190296, -0.0000082594956, -0.0000164992057, -0.00000117329566];
const CALIBRATION_Y = [-146.762510, 0.00374591302, 0.0739678667, 0.00000946247239, -0.0000240825961, 0.00000391378415];

import alignmentData from "../data/map-alignment.json" with { type: "json" };

function lcc(lng, lat) {
  const phi = lat * DEG;
  const lambda = lng * DEG;
  const rho = LCC_F / Math.pow(Math.tan(Math.PI / 4 + phi / 2), LCC_N);
  const theta = LCC_N * (lambda - CENTRAL_MERIDIAN);
  return [rho * Math.sin(theta), LCC_RHO_0 - rho * Math.cos(theta)];
}

export function projectWgs84(lat, lng) {
  const [u, v] = lcc(lng, lat);
  const x0 = AFFINE_X[0] * u + AFFINE_X[1] * v + AFFINE_X[2];
  const y0 = AFFINE_Y[0] * u + AFFINE_Y[1] * v + AFFINE_Y[2];
  const terms = [1, x0, y0, x0 * x0, x0 * y0, y0 * y0];
  const dx = terms.reduce((sum, term, index) => sum + CALIBRATION_X[index] * term, 0);
  const dy = terms.reduce((sum, term, index) => sum + CALIBRATION_Y[index] * term, 0);
  const baseX = x0 + dx;
  const baseY = y0 + dy;
  return applyLocalAlignment(baseX, baseY);
}

const alignmentAnchors = alignmentData.anchors.map((anchor) => {
  const [baseX, baseY] = projectWgs84Base(anchor.lat, anchor.lng);
  return { ...anchor, baseX, baseY, dx: anchor.targetX - baseX, dy: anchor.targetY - baseY };
});

function projectWgs84Base(lat, lng) {
  const [u, v] = lcc(lng, lat);
  const x0 = AFFINE_X[0] * u + AFFINE_X[1] * v + AFFINE_X[2];
  const y0 = AFFINE_Y[0] * u + AFFINE_Y[1] * v + AFFINE_Y[2];
  const terms = [1, x0, y0, x0 * x0, x0 * y0, y0 * y0];
  const dx = terms.reduce((sum, term, index) => sum + CALIBRATION_X[index] * term, 0);
  const dy = terms.reduce((sum, term, index) => sum + CALIBRATION_Y[index] * term, 0);
  return [x0 + dx, y0 + dy];
}

function applyLocalAlignment(baseX, baseY) {
  const exact = alignmentAnchors.find((anchor) => Math.hypot(baseX - anchor.baseX, baseY - anchor.baseY) < 0.5);
  if (exact) return [exact.targetX, exact.targetY];

  // Shepard-style interpolation keeps the correction smooth between verified
  // city marks while preventing a distant anchor from moving western routes.
  const sigma = 250;
  let totalWeight = 0;
  let correctionX = 0;
  let correctionY = 0;
  for (const anchor of alignmentAnchors) {
    const distance = Math.hypot(baseX - anchor.baseX, baseY - anchor.baseY);
    const weight = Math.exp(-((distance / sigma) ** 2) / 2);
    totalWeight += weight;
    correctionX += weight * anchor.dx;
    correctionY += weight * anchor.dy;
  }
  return totalWeight ? [baseX + correctionX / totalWeight, baseY + correctionY / totalWeight] : [baseX, baseY];
}

export function toMapPoint(lat, lng) {
  const [x, y] = projectWgs84(lat, lng);
  return [MAP_IMAGE_HEIGHT - y, x];
}

export function projectPath(path) {
  return path.map(([lat, lng]) => toMapPoint(lat, lng));
}
