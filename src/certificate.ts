import PDFDocument from 'pdfkit';

interface CertOpts { name: string; course: string; code: string; date: string; level: string; }

const INK = '#33303b';
const MUTED = '#857f93';
const GOLD = '#c79a3e';
const GOLD_D = '#a87a26';
const GOLD_L = '#e8cf86';
const GUILLOCHE = '#efe9da';

function starPoints(cx: number, cy: number, outer: number, inner: number, points: number, rot = -Math.PI / 2): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/** Renders an ornate A4-landscape certificate of achievement to a PDF buffer. */
export function generateCertificate(o: CertOpts): Promise<Buffer> {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c as Buffer));
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const W = doc.page.width;
    const H = doc.page.height;

    // ---- background ----
    doc.rect(0, 0, W, H).fill('#ffffff');

    // faint guilloche hairlines across the body
    doc.save();
    doc.rect(225, 24, W - 225 - 24, H - 48).clip();
    doc.lineWidth(0.5).strokeColor(GUILLOCHE);
    for (let y = 36; y < H; y += 9) {
      doc.moveTo(225, y);
      for (let x = 225; x <= W; x += 12) doc.lineTo(x, y + Math.sin(x / 26 + y / 40) * 3);
      doc.stroke();
    }
    doc.restore();

    // ---- gold border frame ----
    doc.lineWidth(3).strokeColor(GOLD).rect(16, 16, W - 32, H - 32).stroke();
    doc.lineWidth(1).strokeColor(GOLD_D).rect(24, 24, W - 48, H - 48).stroke();
    // corner diamonds
    for (const [cx, cy] of [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]] as [number, number][]) {
      doc.polygon([cx, cy - 6], [cx + 6, cy], [cx, cy + 6], [cx - 6, cy]).fill(GOLD);
    }

    // ---- left ornamental panel ----
    const px = 28, py = 28, pw = 188, ph = H - 56;
    const grad = doc.linearGradient(px, py, px + pw, py + ph);
    grad.stop(0, '#e6cd80').stop(0.5, '#cda23f').stop(1, '#b6892f');
    doc.rect(px, py, pw, ph).fill(grad);
    // diamond lattice
    doc.save();
    doc.rect(px, py, pw, ph).clip();
    doc.lineWidth(0.6).strokeColor('#d9b966');
    for (let d = -ph; d < pw + ph; d += 22) {
      doc.moveTo(px + d, py).lineTo(px + d + ph, py + ph).stroke();
      doc.moveTo(px + d, py + ph).lineTo(px + d + ph, py).stroke();
    }
    // diagonal light ribbon sweep
    doc.fillColor('#ffffff').fillOpacity(0.16);
    doc.polygon([px + pw * 0.55, py], [px + pw, py], [px + pw, py + ph * 0.5], [px + pw * 0.1, py + ph]).fill();
    doc.fillOpacity(1);
    doc.restore();

    // ---- seal / medal (overlapping panel edge) ----
    const sx = px + pw, sy = H / 2 - 10, R = 58;
    // ribbon tails
    doc.fillColor(GOLD_D);
    doc.polygon([sx - 18, sy + 30], [sx - 4, sy + 26], [sx - 6, sy + 96], [sx - 22, sy + 84]).fill();
    doc.polygon([sx + 18, sy + 30], [sx + 4, sy + 26], [sx + 6, sy + 96], [sx + 22, sy + 84]).fill();
    doc.fillColor(GOLD).polygon([sx - 6, sy + 96], [sx + 6, sy + 96], [sx, sy + 84]).fill();
    // cog/scalloped ring
    doc.polygon(...starPoints(sx, sy, R, R * 0.9, 22)).fill(GOLD_L);
    doc.circle(sx, sy, R * 0.82).fillAndStroke(GOLD, GOLD_D);
    doc.lineWidth(1.5).circle(sx, sy, R * 0.66).stroke(GOLD_L);
    // crown
    doc.fillColor('#fff7e0');
    doc.polygon([sx - 16, sy - 20], [sx - 16, sy - 32], [sx - 8, sy - 26], [sx, sy - 36], [sx + 8, sy - 26], [sx + 16, sy - 32], [sx + 16, sy - 20]).fill();
    // seal text
    doc.fillColor('#fff7e0').font('Helvetica-Bold').fontSize(9).text('CERTIFICATE', sx - R, sy - 10, { width: R * 2, align: 'center', characterSpacing: 1 });
    doc.font('Helvetica').fontSize(6.5).text('OF ACHIEVEMENT', sx - R, sy + 2, { width: R * 2, align: 'center', characterSpacing: 1.5 });
    // five stars
    for (let i = -2; i <= 2; i++) doc.polygon(...starPoints(sx + i * 11, sy + 20, 3.4, 1.5, 5)).fill('#fff7e0');

    // ---- right content ----
    const left = 250;
    const cw = W - left - 46;
    doc.fillColor(INK).font('Times-Roman').fontSize(54).text('CERTIFICATE', left, 56, { width: cw, characterSpacing: 2 });
    doc.fontSize(26).fillColor(INK).text('of ', left, 118, { continued: true }).fillColor(GOLD_D).text('ACHIEVEMENT', { characterSpacing: 4 });
    doc.fillColor(MUTED).font('Helvetica').fontSize(10).text('HEREBY CERTIFIES THAT', left, 168, { width: cw, characterSpacing: 2 });

    doc.fillColor(INK).font('Times-Italic').fontSize(32).text(o.name, left, 190, { width: cw });
    doc.lineWidth(0.7).strokeColor(GOLD_L).moveTo(left, 234).lineTo(left + Math.min(cw, 360), 234).stroke();

    doc.fillColor(MUTED).font('Helvetica').fontSize(10).text('ATTENDED THE', left, 248, { width: cw, characterSpacing: 2 });
    doc.fillColor(GOLD_D).font('Times-Italic').fontSize(19).text(o.course, left, 266, { width: cw });

    doc.fillColor(MUTED).font('Helvetica').fontSize(9).text(
      `This certifies that ${o.name} has successfully completed the ${o.level.toLowerCase()}-level course “${o.course}” `
      + `and met all assessment requirements of the CourseCorp corporate training programme.`,
      left, 300, { width: cw, lineGap: 3, align: 'left' },
    );

    // signature
    const sigY = H - 96;
    doc.lineWidth(0.8).strokeColor(MUTED).moveTo(left, sigY).lineTo(left + 170, sigY).stroke();
    doc.fillColor(INK).font('Times-Italic').fontSize(15).text('CourseCorp Academy', left, sigY - 26, { width: 170, align: 'center' });
    doc.fillColor(MUTED).font('Helvetica').fontSize(9).text('Training Director', left, sigY + 6, { width: 170, align: 'center', characterSpacing: 1 });

    // two seals bottom-right
    const seal = (cx: number, top: string, mid: string) => {
      doc.lineWidth(1).circle(cx, sigY + 2, 30).fillAndStroke('#f5eedd', GOLD);
      doc.lineWidth(0.6).circle(cx, sigY + 2, 24).stroke(GOLD_L);
      doc.fillColor(GOLD_D).font('Helvetica-Bold').fontSize(6.5).text(top, cx - 28, sigY - 10, { width: 56, align: 'center', characterSpacing: 0.5 });
      doc.fillColor(INK).font('Helvetica-Bold').fontSize(7).text(mid, cx - 28, sigY, { width: 56, align: 'center' });
      doc.fillColor(MUTED).font('Helvetica').fontSize(5.5).text(o.code, cx - 28, sigY + 12, { width: 56, align: 'center' });
    };
    seal(W - 150, 'ISSUED ON', o.date.length > 12 ? o.date.split(',')[0] : o.date);
    seal(W - 80, 'VERIFIED', 'COURSECORP');

    doc.end();
  });
}
