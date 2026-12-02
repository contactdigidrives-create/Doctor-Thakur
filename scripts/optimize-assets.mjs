import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const dirs = [
  './public/assets/images',
  './assets/images',
  './src/assets/images'
];

dirs.forEach(d => fs.mkdirSync(d, { recursive: true }));

async function optimizeImages() {
  console.log('Optimizing images...');

  // 1. dr_sayanta_hero_main
  const heroMainBuf = fs.readFileSync('./public/assets/images/dr_sayanta_hero_main.png');
  const heroMainWebp = await sharp(heroMainBuf).webp({ quality: 85, effort: 4 }).toBuffer();
  // Optimized fallback PNG
  const heroMainPng = await sharp(heroMainBuf).png({ quality: 85, compressionLevel: 9 }).toBuffer();

  // 2. dr_sayanta_hero
  const heroBuf = fs.readFileSync('./public/assets/images/dr_sayanta_hero.png');
  const heroWebp = await sharp(heroBuf).webp({ quality: 85, effort: 4 }).toBuffer();
  const heroPng = await sharp(heroBuf).png({ quality: 85, compressionLevel: 9 }).toBuffer();

  // 3. indian_doctor_consultation
  const consultBuf = fs.readFileSync('./public/assets/images/indian_doctor_consultation.jpg');
  const consultWebp = await sharp(consultBuf).webp({ quality: 82, effort: 4 }).toBuffer();
  const consultJpg = await sharp(consultBuf).jpeg({ quality: 80, mozjpeg: true }).toBuffer();

  // 4. smart_insulin_pen
  const insulinBuf = fs.readFileSync('./public/assets/images/smart_insulin_pen.jpg');
  const insulinWebp = await sharp(insulinBuf).webp({ quality: 82, effort: 4 }).toBuffer();
  const insulinJpg = await sharp(insulinBuf).jpeg({ quality: 80, mozjpeg: true }).toBuffer();

  // Write all optimized assets across directories
  for (const dir of dirs) {
    fs.writeFileSync(path.join(dir, 'dr_sayanta_hero_main.webp'), heroMainWebp);
    fs.writeFileSync(path.join(dir, 'dr_sayanta_hero_main.png'), heroMainPng);

    fs.writeFileSync(path.join(dir, 'dr_sayanta_hero.webp'), heroWebp);
    fs.writeFileSync(path.join(dir, 'dr_sayanta_hero.png'), heroPng);

    fs.writeFileSync(path.join(dir, 'indian_doctor_consultation.webp'), consultWebp);
    fs.writeFileSync(path.join(dir, 'indian_doctor_consultation.jpg'), consultJpg);

    fs.writeFileSync(path.join(dir, 'smart_insulin_pen.webp'), insulinWebp);
    fs.writeFileSync(path.join(dir, 'smart_insulin_pen.jpg'), insulinJpg);
  }

  console.log('Images optimized successfully!');
  console.log('dr_sayanta_hero_main.webp:', (heroMainWebp.length / 1024).toFixed(1), 'KB');
  console.log('dr_sayanta_hero.webp:', (heroWebp.length / 1024).toFixed(1), 'KB');
  console.log('indian_doctor_consultation.webp:', (consultWebp.length / 1024).toFixed(1), 'KB');
  console.log('smart_insulin_pen.webp:', (insulinWebp.length / 1024).toFixed(1), 'KB');
}

optimizeImages().catch(console.error);
