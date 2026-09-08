function getMagneticTransform(wordCenter, pointer, radius = 150) {
  const deltaX = pointer.x - wordCenter.x;
  const deltaY = pointer.y - wordCenter.y;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance >= radius) {
    return { x: 0, y: 0, scale: 1 };
  }

  const strength = 1 - distance / radius;
  const directionX = distance === 0 ? 0 : deltaX / distance;
  const directionY = distance === 0 ? 0 : deltaY / distance;
  const travel = 12 * strength;

  return {
    x: directionX * travel,
    y: directionY * travel,
    scale: 1 + 0.08 * strength,
  };
}

const wordCloudMotion = { getMagneticTransform };

if (typeof window !== "undefined") {
  window.WordCloudMotion = wordCloudMotion;
}

if (typeof module !== "undefined") {
  module.exports = wordCloudMotion;
}
