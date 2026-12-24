'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze, getBlockName } = require('../analyzer.js');
const blocks = require('../blocks.js');

const one = (text) => {
  const result = analyze(text);
  assert.equal(result.length, 1);
  return result[0];
};

test('空文字列', () => assert.deepEqual(analyze(''), []));

test('基本的な文字', () => {
  assert.deepEqual(one('あ'), {
    index: 1, display: 'あ', isPlaceholder: false, codePoint: 'U+3042', block: '平仮名',
    category: 'Lo その他の文字', utf8: 'E3 81 82', utf16: '42 30', note: '',
  });
  assert.equal(one('é').utf8, 'C3 A9');
});

test('サロゲートペア', () => {
  const r = one('𠮷');
  assert.equal(r.codePoint, 'U+20BB7');
  assert.equal(r.utf8, 'F0 A0 AE B7');
  assert.equal(r.utf16, '42 D8 B7 DF');
});

test('異体字セレクタは直前の文字にまとめ、バイト列は基底文字のみ', () => {
  const r = analyze('葛\u{E0100}城');
  assert.deepEqual(r.map((x) => [x.index, x.codePoint, x.note]),
    [[1, 'U+845B', 'IVS: U+E0100'], [2, 'U+57CE', '']]);
  assert.equal(r[0].display, '葛\u{E0100}');
  assert.equal(r[0].utf8, 'E8 91 9B');
  assert.equal(one('❤\uFE0F').note, 'IVS: U+FE0F');
  assert.equal(one('𠮷\u{E0101}').note, 'IVS: U+E0101');
});

test('先頭の異体字セレクタは単独の文字として扱う', () => {
  assert.equal(one('\u{E0100}').block, '異体字セレクタ(IVS)');
});

test('制御文字の表示', () => {
  assert.deepEqual(analyze('\r\n\t\0\x7F\x85').map((r) => r.display),
    ['[CR]', '[LF]', '[TAB]', '[00]', '[7F]', '[85]']);
});

test('単独サロゲートで例外を出さない', () => {
  const r = analyze('\uD842a\uDFB7');
  assert.deepEqual(r.map((x) => x.display), ['[D842]', 'a', '[DFB7]']);
  assert.equal(r[0].utf8, '（変換不可）');
  assert.equal(r[0].utf16, '42 D8');
  assert.equal(r[0].category, 'Cs サロゲート');
});

test('ブロック表は昇順で重ならない', () => {
  for (let i = 0; i < blocks.length; i++) {
    assert.ok(blocks[i][0] <= blocks[i][1]);
    if (i > 0) assert.ok(blocks[i - 1][1] < blocks[i][0]);
  }
});

test('ブロック名（デスクトップ版の表で誤っていた範囲を含む）', () => {
  const expected = [
    [0x0530, 'Armenian'], [0x052F, 'Cyrillic Supplement'], [0x0700, 'Syriac'], [0x0B85, 'Tamil'],
    [0x1000, 'Myanmar'], [0x10A0, 'Georgian'], [0x1100, 'ハングル字母'], [0x2C00, 'Glagolitic'],
    [0x31F0, '片仮名拡張'], [0x9FFF, 'CJK統合漢字'], [0xFB01, 'Alphabetic Presentation Forms'],
    [0xFDFF, 'Arabic Presentation Forms-A'], [0xFE0F, '異体字セレクタ(VS1-16)'], [0xFE10, '縦書き形'],
    [0x1B002, '仮名補助'], [0x1FA00, 'Chess Symbols'], [0x1FA77, '記号・絵文字拡張A'],
    [0x1FC00, 'ブロックなし'], [0x20000, 'CJK統合漢字拡張B'], [0x2A6DF, 'CJK統合漢字拡張B'],
    [0x2A700, 'CJK統合漢字拡張C'], [0x2B740, 'CJK統合漢字拡張D'], [0x2B820, 'CJK統合漢字拡張E'],
    [0x2CEB0, 'CJK統合漢字拡張F'], [0x2EBF0, 'CJK統合漢字拡張I'], [0x2F800, 'CJK互換漢字補助'],
    [0x30000, 'CJK統合漢字拡張G'], [0x31350, 'CJK統合漢字拡張H'], [0x323B0, 'CJK統合漢字拡張J'],
    [0xE0100, '異体字セレクタ(IVS)'], [0x10FFFF, '私用領域(Plane16)'],
  ];
  for (const [cp, name] of expected) assert.equal(getBlockName(cp), name, `U+${cp.toString(16)}`);
});
