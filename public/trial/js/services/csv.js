import { LIMITS } from '../config.js';

/** Parse bounded task,value CSV, including quoted fields and UTF-8 BOM. */
export function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (quoted) throw Error('CSV 引号未闭合');
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  const head = (rows.shift() || []).map((x) =>
    x
      .trim()
      .toLowerCase()
      .replace(/^\uFEFF/, ''),
  );
  const a = head.indexOf('task'),
    b = head.indexOf('value');
  if (a < 0 || b < 0) throw Error('需要 task,value 两列，例如 compile,26');
  if (!rows.length || rows.length > LIMITS.csvRows) throw Error('请提供 1–100 行任务');
  return rows.map((r, i) => {
    const value = Number(r[b]);
    if (
      !r[a]?.trim() ||
      !r[b]?.trim() ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > LIMITS.taskValue
    )
      throw Error('第 ' + (i + 2) + ' 行需要任务名称与 0–100000 的正数');
    return { task: r[a].trim().slice(0, LIMITS.taskNameLength), value };
  });
}
