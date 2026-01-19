#!/usr/bin/env node
/**
 * Generate PNG icons for the extension
 * Run: node create-icons.js
 * Requires: npm install canvas
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const sizes = [16, 48, 128];

function drawIcon(ctx, size) {
  const scale = size / 128;
  
  // Background with rounded corners
  ctx.fillStyle = '#4E74FA';
  ctx.beginPath();
  const radius = size * 0.2;
  ctx.roundRect(0, 0, size, size, radius);
  ctx.fill();
  
  // Gradient overlay
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, 'rgba(236, 156, 212, 0.3)');
  gradient.addColorStop(1, 'rgba(78, 116, 250, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.fill();
  
  // Draw send icon (paper plane)
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  
  // Paper plane
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.moveTo(-40 * scale, 0);
  ctx.lineTo(40 * scale, -30 * scale);
  ctx.lineTo(10 * scale, 0);
  ctx.lineTo(40 * scale, 30 * scale);
  ctx.closePath();
  ctx.fill();
  
  // Inner detail
  ctx.fillStyle = 'rgba(78, 116, 250, 0.3)';
  ctx.beginPath();
  ctx.moveTo(10 * scale, 0);
  ctx.lineTo(40 * scale, -30 * scale);
  ctx.lineTo(40 * scale, 30 * scale);
  ctx.closePath();
  ctx.fill();
  
  ctx.restore();
}

// Generate icons
sizes.forEach(size => {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  drawIcon(ctx, size);
  
  const buffer = canvas.toBuffer('image/png');
  const filename = path.join(__dirname, `icon${size}.png`);
  fs.writeFileSync(filename, buffer);
  console.log(`✓ Created ${filename}`);
});

console.log('\nAll icons generated successfully!');
