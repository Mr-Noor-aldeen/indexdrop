/* Run with: node test.js */
const assert = require('assert');
const I = require('./core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (err) { console.error('FAIL ' + name); console.error('     ' + err.message); process.exitCode = 1; }
}

const PANDAS = I.parseCsv('Unnamed: 0,name,city\n0,Ana,Lisbon\n1,Ben,Berlin\n2,Cara,Milan');

test('an Unnamed: 0 column is found', () => {
  const junk = I.findJunk(PANDAS);
  assert.strictEqual(junk.length, 1);
  assert.strictEqual(junk[0].name, 'Unnamed: 0');
  assert.strictEqual(junk[0].sure, true);
});

test('an Index header is found', () => {
  const junk = I.findJunk(I.parseCsv('Index,name\n1,Ana\n2,Ben\n3,Cara'));
  assert.strictEqual(junk[0].name, 'Index');
});

test('a level_0 header is found', () => {
  const junk = I.findJunk(I.parseCsv('level_0,name\n1,Ana\n2,Ben\n3,Cara'));
  assert.strictEqual(junk[0].name, 'level_0');
});

test('a plain unnamed header with a number is found', () => {
  const junk = I.findJunk(I.parseCsv('Unnamed: 3,name\n1,Ana\n2,Ben\n3,Cara'));
  assert.strictEqual(junk[0].name, 'Unnamed: 3');
});

test('a column counting up from 0 with no header is offered, but not marked sure', () => {
  const junk = I.findJunk(I.parseCsv(',name\n0,Ana\n1,Ben\n2,Cara'));
  assert.strictEqual(junk.length, 1);
  assert.strictEqual(junk[0].sure, false);
  assert.match(junk[0].reason, /count up from 0/);
});

test('a real id column that starts higher is left alone', () => {
  assert.deepStrictEqual(I.findJunk(I.parseCsv('id,name\n7,Ana\n8,Ben\n9,Cara')), []);
});

test('a year column is left alone', () => {
  assert.deepStrictEqual(I.findJunk(I.parseCsv('year,name\n2020,Ana\n2021,Ben\n2022,Cara')), []);
});

test('a quantity column with gaps is left alone', () => {
  assert.deepStrictEqual(I.findJunk(I.parseCsv('name,qty\nAna,3\nBen,1\nCara,7')), []);
});

test('a text column is never an index', () => {
  assert.deepStrictEqual(I.findJunk(I.parseCsv('name\nAna\nBen\nCara')), []);
});

test('a header is matched however it is capitalised', () => {
  assert.strictEqual(I.looksLikeIndexHeader('unnamed: 1'), true);
  assert.strictEqual(I.looksLikeIndexHeader('INDEX'), true);
  assert.strictEqual(I.looksLikeIndexHeader('Name'), false);
});

test('dropping a column takes it out of every row', () => {
  const out = I.dropColumns(PANDAS, [0]);
  assert.deepStrictEqual(out.rows[0], ['name', 'city']);
  assert.deepStrictEqual(out.rows[1], ['Ana', 'Lisbon']);
});

test('the dropped column is named in the report', () => {
  const out = I.dropColumns(PANDAS, [0]);
  assert.deepStrictEqual(out.dropped, ['Unnamed: 0']);
  assert.strictEqual(out.keptColumns, 2);
});

test('two columns can be dropped at once', () => {
  const rows = I.parseCsv('Unnamed: 0,name,Index\n0,Ana,1\n1,Ben,2\n2,Cara,3');
  const out = I.dropColumns(rows, [0, 2]);
  assert.deepStrictEqual(out.rows[0], ['name']);
});

test('every row keeps the same width after dropping', () => {
  const out = I.dropColumns(PANDAS, [0]);
  const width = out.rows[0].length;
  assert.ok(out.rows.every(function (row) { return row.length === width; }));
});

test('dropping nothing leaves the file as it was', () => {
  const out = I.dropColumns(PANDAS, []);
  assert.deepStrictEqual(out.rows, PANDAS);
});

test('dropping every column is refused with a reason', () => {
  const out = I.dropColumns(I.parseCsv('a\n1'), [0]);
  assert.match(out.reason, /drop every column/);
});

test('an empty file is refused with a reason', () => {
  assert.match(I.dropColumns([], [0]).reason, /empty/);
});

test('the file that was loaded is not modified', () => {
  I.dropColumns(PANDAS, [0]);
  assert.strictEqual(PANDAS[0][0], 'Unnamed: 0');
});

test('a quoted value with a comma survives a round trip', () => {
  assert.strictEqual(I.parseCsv(I.toCsv([['Ana, A.']]))[0][0], 'Ana, A.');
});

test('a semicolon file is read as columns', () => {
  assert.deepStrictEqual(I.parseCsv('a;b\n1;2')[1], ['1', '2']);
});

test('a column of one row is not treated as an index', () => {
  assert.deepStrictEqual(I.findJunk(I.parseCsv('n\n0')), []);
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = I.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = I.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
if (passed !== 23) { console.error('expected 23 checks, ran ' + passed); process.exitCode = 1; }
