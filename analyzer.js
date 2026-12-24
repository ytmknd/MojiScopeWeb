// 文字解析ロジック（デスクトップ版 MojiScope の Form1.cs から移植）。
// file:// でも動くよう ES モジュールではなく通常のスクリプトとして読み込む。
(function (root) {
  'use strict';

  const CATEGORIES = [
    ['Lu', '大文字'], ['Ll', '小文字'], ['Lt', '頭文字'], ['Lm', '修飾文字'], ['Lo', 'その他の文字'],
    ['Mn', '非空白結合文字'], ['Mc', '空白結合文字'], ['Me', '囲い結合文字'],
    ['Nd', '十進数字'], ['Nl', '文字数字'], ['No', 'その他の数字'],
    ['Zs', '空白区切り'], ['Zl', '行区切り'], ['Zp', '段落区切り'],
    ['Cc', '制御文字'], ['Cf', '書式文字'], ['Cs', 'サロゲート'], ['Co', '私用領域'],
    ['Pc', '接続句読点'], ['Pd', 'ダッシュ句読点'], ['Ps', '開き句読点'], ['Pe', '閉じ句読点'],
    ['Pi', '始引用符'], ['Pf', '終引用符'], ['Po', 'その他の句読点'],
    ['Sm', '数学記号'], ['Sc', '通貨記号'], ['Sk', '修飾記号'], ['So', 'その他の記号'],
    ['Cn', '未割り当て'],
  ].map(([code, label]) => ({ name: `${code} ${label}`, re: new RegExp(`^\\p{${code}}$`, 'u') }));

  const BLOCKS = typeof module !== 'undefined' && module.exports ? require('./blocks.js') : root.MojiScopeBlocks;

  const hex = (n, width) => n.toString(16).toUpperCase().padStart(width, '0');
  const formatCodePoint = (cp) => `U+${hex(cp, 4)}`;
  const isSurrogate = (cp) => cp >= 0xD800 && cp <= 0xDFFF;
  const isVariationSelector = (cp) =>
    (cp >= 0xFE00 && cp <= 0xFE0F) || (cp >= 0xE0100 && cp <= 0xE01EF);

  // 二分探索。どのブロックにも属さない範囲は「ブロックなし」とする。
  function getBlockName(cp) {
    let lo = 0;
    let hi = BLOCKS.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const [start, end, name] = BLOCKS[mid];
      if (cp < start) hi = mid - 1;
      else if (cp > end) lo = mid + 1;
      else return name;
    }
    return 'ブロックなし';
  }

  const categoryCache = new Map();
  function getCategoryName(cp) {
    let name = categoryCache.get(cp);
    if (name === undefined) {
      const ch = String.fromCodePoint(cp);
      name = CATEGORIES.find((c) => c.re.test(ch)).name;
      categoryCache.set(cp, name);
    }
    return name;
  }

  function utf8Hex(cp) {
    if (isSurrogate(cp)) return '（変換不可）'; // 単独サロゲートは UTF-8 で表現できない
    let bytes;
    if (cp <= 0x7F) bytes = [cp];
    else if (cp <= 0x7FF) bytes = [0xC0 | (cp >> 6), 0x80 | (cp & 0x3F)];
    else if (cp <= 0xFFFF) bytes = [0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F)];
    else bytes = [0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F)];
    return bytes.map((b) => hex(b, 2)).join(' ');
  }

  function utf16leHex(cp) {
    const ch = String.fromCodePoint(cp);
    const bytes = [];
    for (let i = 0; i < ch.length; i++) {
      const unit = ch.charCodeAt(i);
      bytes.push(hex(unit & 0xFF, 2), hex(unit >> 8, 2));
    }
    return bytes.join(' ');
  }

  function placeholder(cp) {
    if (cp === 0x0D) return '[CR]';
    if (cp === 0x0A) return '[LF]';
    if (cp === 0x09) return '[TAB]';
    if (cp < 0x20 || (cp >= 0x7F && cp <= 0x9F)) return `[${hex(cp, 2)}]`;
    if (isSurrogate(cp)) return `[${hex(cp, 4)}]`;
    return null;
  }

  // 1文字（基底文字＋異体字セレクタ）ずつ解析結果を返す。
  function* iterate(text) {
    let index = 1;
    let i = 0;
    while (i < text.length) {
      const cp = text.codePointAt(i);
      i += cp > 0xFFFF ? 2 : 1;

      let selector = null;
      const next = text.codePointAt(i);
      if (next !== undefined && isVariationSelector(next)) {
        selector = next;
        i += next > 0xFFFF ? 2 : 1;
      }

      const mark = placeholder(cp);
      yield {
        index: index++,
        display: mark ?? String.fromCodePoint(cp) + (selector === null ? '' : String.fromCodePoint(selector)),
        isPlaceholder: mark !== null,
        codePoint: formatCodePoint(cp),
        block: getBlockName(cp),
        category: getCategoryName(cp),
        utf8: utf8Hex(cp),
        utf16: utf16leHex(cp),
        note: selector === null ? '' : `IVS: ${formatCodePoint(selector)}`,
      };
    }
  }

  const api = { iterate, analyze: (text) => [...iterate(text)], getBlockName, getCategoryName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MojiScope = api;
})(globalThis);
