const downloadBlob = (content, fileName, mimeType) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export const exportAsJson = (payload, fileName) => {
  downloadBlob(JSON.stringify(payload, null, 2), fileName, 'application/json');
};

// Spreadsheets run text that starts with these characters as a formula, so mark it as text.
const toCsvCell = (value) => {
  const text = String(value ?? '');
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const exportAsCsv = (rows, fileName) => {
  if (!rows.length) {
    return;
  }
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((header) => toCsvCell(row[header]))
        .join(',')
    ),
  ];
  downloadBlob(csvLines.join('\n'), fileName, 'text/csv;charset=utf-8;');
};
