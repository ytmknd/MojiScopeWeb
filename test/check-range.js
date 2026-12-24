'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze } = require('../analyzer.js');

// 全コードポイントの検査。node --test はファイル単位で並列に動くため、範囲ごとにファイルを分けている。
module.exports = function checkRange(start, end) {
  test(`U+${start.toString(16)}〜U+${end.toString(16)}: ブロック名とカテゴリが決まり、UTF-8 が標準の変換と一致する`, () => {
    for (let cp = start; cp <= end; cp++) {
      const ch = String.fromCodePoint(cp);
      const r = analyze(ch)[0];
      if (!r.block || !r.category) assert.fail(`U+${cp.toString(16)}`);
      if (cp >= 0xD800 && cp <= 0xDFFF) continue;
      const actual = r.utf8.replaceAll(' ', '').toLowerCase();
      if (actual !== Buffer.from(ch, 'utf8').toString('hex')) assert.fail(`U+${cp.toString(16)}`);
    }
  });
};
