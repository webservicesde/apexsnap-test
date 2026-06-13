const sharp = require('sharp');
const path = require('path');

const imgPath = 'C:/Users/archi/.gemini/antigravity/brain/715bf7c1-807d-438c-ae8d-cd1f8422b26d/media__1781095954493.png';
const scratchDir = 'C:/Users/archi/.gemini/antigravity/brain/715bf7c1-807d-438c-ae8d-cd1f8422b26d/scratch';

async function cropAndScale(name, top, height, left = 0, width = 289) {
  const destPath = path.join(scratchDir, `${name}.png`);
  await sharp(imgPath)
    .extract({ left, top, width, height })
    .resize({ width: width * 3, kernel: sharp.kernel.lanczos3 })
    .toFile(destPath);
  console.log(`Saved ${destPath}`);
}

async function run() {
  try {
    // Crop the middle cards (Corporate and Roaming) from top = 560 to 730
    await cropAndScale('middle_cards', 560, 170);
  } catch (err) {
    console.error(err);
  }
}

run();
