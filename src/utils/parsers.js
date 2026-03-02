const fs = require('fs');
const path = require('path');
const logger = require('./logger');

async function parseFile(filePath, mimeType) {
  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case '.pdf': return parsePDF(filePath);
    case '.docx': return parseDOCX(filePath);
    case '.txt': case '.md': return parseTXT(filePath);
    case '.csv': return parseCSV(filePath);
    default: throw new Error(`Unsupported file type: ${ext}`);
  }
}

async function parsePDF(filePath) {
  const pdfParse = require('pdf-parse');
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  logger.info(`PDF parsed: ${data.numpages} pages, ${data.text.length} chars`);
  return { text: data.text, pages: data.numpages, type: 'pdf' };
}

async function parseDOCX(filePath) {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  logger.info(`DOCX parsed: ${result.value.length} chars`);
  return { text: result.value, pages: null, type: 'docx' };
}

async function parseTXT(filePath) {
  const text = fs.readFileSync(filePath, 'utf-8');
  return { text, pages: null, type: 'txt' };
}

async function parseCSV(filePath) {
  const { parse } = require('csv-parse/sync');
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, { columns: true, skip_empty_lines: true });

  // Convert CSV rows to readable text
  const text = records.map((row, i) => {
    const fields = Object.entries(row).map(([k, v]) => `${k}: ${v}`).join(', ');
    return `Row ${i + 1}: ${fields}`;
  }).join('\n');

  return { text, pages: null, type: 'csv', rows: records.length };
}

module.exports = { parseFile };
