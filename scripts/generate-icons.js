/**
 * Icon Generation Script for Travel Agentic PWA
 *
 * This script helps generate PNG icons from the SVG source.
 *
 * Prerequisites:
 * npm install sharp
 *
 * Usage:
 * node scripts/generate-icons.js
 *
 * Or use an online tool like:
 * - https://realfavicongenerator.net/
 * - https://www.pwabuilder.com/imageGenerator
 *
 * Upload public/icons/icon.svg and download the generated icons.
 */

const fs = require('fs');
const path = require('path');

// Check if sharp is available
let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.log('Sharp is not installed. Install it with: npm install sharp');
  console.log('\nAlternatively, use an online icon generator:');
  console.log('1. Go to https://realfavicongenerator.net/');
  console.log('2. Upload public/icons/icon.svg');
  console.log('3. Download and extract the generated icons to public/icons/');
  process.exit(0);
}

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const inputSvg = path.join(__dirname, '../public/icons/icon.svg');
const outputDir = path.join(__dirname, '../public/icons');

async function generateIcons() {
  console.log('Generating PWA icons...');

  for (const size of sizes) {
    const outputFile = path.join(outputDir, `icon-${size}x${size}.png`);

    await sharp(inputSvg)
      .resize(size, size)
      .png()
      .toFile(outputFile);

    console.log(`Created: icon-${size}x${size}.png`);
  }

  // Generate apple-touch-icon
  await sharp(inputSvg)
    .resize(180, 180)
    .png()
    .toFile(path.join(__dirname, '../public/apple-touch-icon.png'));
  console.log('Created: apple-touch-icon.png');

  // Generate favicon
  await sharp(inputSvg)
    .resize(32, 32)
    .png()
    .toFile(path.join(__dirname, '../public/favicon.png'));
  console.log('Created: favicon.png');

  console.log('\nDone! Icons generated successfully.');
}

generateIcons().catch(console.error);
