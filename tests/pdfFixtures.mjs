import { Buffer } from 'node:buffer';

// Minimal synthetic PDFs keep browser tests independent of patient files.
function assemble(objects) {
    const chunks = [Buffer.from('%PDF-1.4\n')];
    const offsets = [0];
    let size = chunks[0].length;
    objects.forEach((value, index) => {
        const chunk = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), Buffer.from(value), Buffer.from('\nendobj\n')]);
        offsets.push(size);
        chunks.push(chunk);
        size += chunk.length;
    });
    const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${size}\n%%EOF`;
    return Buffer.concat([...chunks, Buffer.from(xref)]);
}

export function textPdf(pageCount = 1) {
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        `<< /Type /Pages /Count ${pageCount} /Kids [${Array.from({ length: pageCount }, (_, index) => `${4 + index * 2} 0 R`).join(' ')}] >>`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ];
    for (let index = 0; index < pageCount; index++) {
        const content = `BT /F1 12 Tf 40 750 Td (Synthetic medical report page ${index + 1}: Hemoglobin 12.4 g/dL.) Tj ET`;
        objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`);
        objects.push(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`);
    }
    return assemble(objects);
}

export function scannedPdf(jpeg) {
    const content = 'q 500 0 0 150 40 500 cm /Im0 Do Q';
    return assemble([
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Count 1 /Kids [4 0 R] >>',
        Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 1000 /Height 300 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, Buffer.from('\nendstream')]),
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 3 0 R >> >> /Contents 5 0 R >>',
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]);
}
