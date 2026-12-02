import fs from 'fs';
import sharp from 'sharp';

// SVG matching the uploaded Rod of Asclepius with peach rounded squircle background and terracotta snake & staff
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <clipPath id="squircle">
      <rect x="36" y="36" width="440" height="440" rx="100" ry="100" />
    </clipPath>
  </defs>

  <!-- Background Squircle Badge -->
  <rect x="36" y="36" width="440" height="440" rx="100" ry="100" fill="#faeae1" />

  <g id="asclepius-symbol">
    <!-- Central Staff -->
    <!-- Staff Top Sphere -->
    <circle cx="256" cy="158" r="17" fill="#9d3615" />
    <!-- Vertical Rod -->
    <rect x="245" y="158" width="22" height="215" rx="11" ry="11" fill="#9d3615" />

    <!-- Coiled Serpent -->
    <!-- Head & Upper loop -->
    <!-- Snake Head (top-left) -->
    <path d="M 215 162 C 185 162 178 185 186 200 C 193 214 218 216 238 206 C 248 201 254 185 244 172 C 236 163 225 162 215 162 Z" fill="#9d3615" />
    <!-- White Eye Dot -->
    <circle cx="206" cy="180" r="4.2" fill="#ffffff" />

    <!-- First Loop: from head across staff to right -->
    <path d="M 235 170 
             C 260 166 295 168 316 182 
             C 334 195 334 220 316 234 
             C 298 248 268 246 250 248" 
          fill="none" stroke="#9d3615" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Second Loop: across staff to the left -->
    <path d="M 256 248
             C 226 250 200 262 200 286 
             C 200 310 230 326 256 328" 
          fill="none" stroke="#9d3615" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Third Loop / Tail: from left across staff and wrapping base -->
    <path d="M 252 328
             C 272 330 280 342 274 356
             C 268 368 250 374 238 368
             C 230 364 225 352 226 342" 
          fill="none" stroke="#9d3615" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Front Crossing overlay to achieve authentic 3D snake wrapping effect -->
    <!-- Middle cross segment in front of staff -->
    <path d="M 270 242 C 256 247 242 253 232 260" 
          fill="none" stroke="#9d3615" stroke-width="26" stroke-linecap="round" />

    <!-- Lower cross segment wrapping staff -->
    <path d="M 240 332 C 252 336 265 344 270 354" 
          fill="none" stroke="#9d3615" stroke-width="24" stroke-linecap="round" />
  </g>
</svg>`;

// Standalone favicon version with tight padding for small browser tab icons
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <!-- Rounded Squircle Badge -->
  <rect x="16" y="16" width="480" height="480" rx="110" ry="110" fill="#faeae1" />

  <g transform="translate(0, 0)">
    <!-- Central Staff Top Sphere -->
    <circle cx="256" cy="154" r="18" fill="#9d3615" />
    <!-- Vertical Rod -->
    <rect x="244" y="154" width="24" height="225" rx="12" ry="12" fill="#9d3615" />

    <!-- Snake Head -->
    <path d="M 215 158 C 180 158 172 184 182 201 C 191 216 218 218 238 207 C 248 202 254 185 244 170 C 235 159 224 158 215 158 Z" fill="#9d3615" />
    <circle cx="204" cy="178" r="4.8" fill="#ffffff" />

    <!-- First Loop (right side) -->
    <path d="M 235 168 C 265 164 300 166 322 182 C 342 196 342 224 322 239 C 302 254 268 250 250 252" 
          fill="none" stroke="#9d3615" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Second Loop (left side) -->
    <path d="M 256 252 C 222 254 194 268 194 294 C 194 318 226 335 256 337" 
          fill="none" stroke="#9d3615" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Third Loop / Tail (wrapping lower staff) -->
    <path d="M 252 337 C 274 340 284 352 278 368 C 270 380 250 387 236 379 C 226 374 220 361 222 350" 
          fill="none" stroke="#9d3615" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Front crossing touches -->
    <path d="M 272 246 C 256 251 240 257 230 265" 
          fill="none" stroke="#9d3615" stroke-width="28" stroke-linecap="round" />
    <path d="M 238 340 C 252 345 266 354 272 365" 
          fill="none" stroke="#9d3615" stroke-width="25" stroke-linecap="round" />
  </g>
</svg>`;

async function run() {
  fs.mkdirSync('./public/assets/images', { recursive: true });
  fs.mkdirSync('./public', { recursive: true });

  // Save SVGs
  fs.writeFileSync('./public/favicon.svg', faviconSvg);
  fs.writeFileSync('./public/assets/images/site-icon.svg', svgContent);

  const svgBuffer = Buffer.from(faviconSvg);

  // Generate PNGs at various sizes
  await sharp(svgBuffer).resize(32, 32).png().toFile('./public/favicon.png');
  await sharp(svgBuffer).resize(180, 180).png().toFile('./public/apple-touch-icon.png');
  await sharp(svgBuffer).resize(192, 192).png().toFile('./public/icon-192.png');
  await sharp(svgBuffer).resize(512, 512).png().toFile('./public/icon-512.png');
  await sharp(svgBuffer).resize(512, 512).png().toFile('./public/assets/images/site-icon.png');

  // Also copy to root for legacy fallback
  fs.copyFileSync('./public/favicon.svg', './favicon.svg');
  fs.copyFileSync('./public/favicon.png', './favicon.png');
  fs.copyFileSync('./public/apple-touch-icon.png', './apple-touch-icon.png');

  console.log('Site icons generated successfully!');
}

run().catch(console.error);
