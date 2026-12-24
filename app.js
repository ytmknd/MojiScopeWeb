(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const fontSelect = $('font');
  const customFont = $('customFont');
  const sizeSelect = $('size');
  const loadButton = $('loadFonts');
  const fontStatus = $('fontStatus');
  const input = $('input');
  const rows = $('rows');
  const resultPane = $('result');

  const IPAMJ_NAMES = ['IPAmj明朝', 'IPAmjMincho'];
  const DEFAULT_FONT = 'Yu Gothic UI';
  const PRESET_FONTS = [
    'IPAmj明朝', DEFAULT_FONT, 'Yu Gothic', 'Yu Mincho', 'Meiryo', 'MS Gothic', 'MS Mincho',
    'BIZ UDGothic', 'BIZ UDMincho', 'Hiragino Sans', 'Hiragino Mincho ProN', 'Noto Sans JP', 'Noto Serif JP',
  ];
  const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];
  const CUSTOM = '\0custom';

  // ---- フォント ----

  function fillFonts(names, selected) {
    const list = names.includes(selected) || selected === CUSTOM ? names : [selected, ...names];
    fontSelect.replaceChildren(
      ...list.map((name) => new Option(name, name)),
      new Option('フォント名を直接入力…', CUSTOM),
    );
    fontSelect.value = selected;
  }

  function applyFont() {
    const custom = fontSelect.value === CUSTOM;
    customFont.hidden = !custom;
    const name = custom ? customFont.value.trim() : fontSelect.value;
    // CSS.escape でフォント名中の引用符や記号を無害化する
    const family = (name ? `${CSS.escape(name)}, ` : '') + `"${DEFAULT_FONT}", sans-serif`;
    input.style.fontFamily = family;
    input.style.fontSize = `${sizeSelect.value}pt`;
    rows.style.setProperty('--glyph-font', family);
  }

  async function hasIpamj() {
    const src = IPAMJ_NAMES.map((n) => `local("${n}")`).join(', ');
    try {
      await new FontFace('mojiscope-probe', src).load();
      return true;
    } catch {
      return false;
    }
  }

  async function loadInstalledFonts() {
    loadButton.disabled = true;
    fontStatus.textContent = '';
    try {
      const fonts = await window.queryLocalFonts();
      const names = [...new Set(fonts.map((f) => f.family))].sort((a, b) => a.localeCompare(b, 'ja'));
      if (names.length === 0) {
        fontStatus.textContent = 'フォントを取得できませんでした（ブラウザーの許可設定を確認してください）';
        return;
      }
      let selected = fontSelect.value;
      if (IPAMJ_NAMES.includes(selected)) {
        selected = names.find((n) => IPAMJ_NAMES.includes(n)) ?? selected;
      }
      fillFonts(names, selected);
      applyFont();
      fontStatus.textContent = `${names.length} 書体を読み込みました`;
    } catch (e) {
      fontStatus.textContent = e.name === 'NotAllowedError' || e.name === 'SecurityError'
        ? 'フォントへのアクセスが許可されませんでした'
        : `フォントを取得できませんでした（${e.message}）`;
    } finally {
      loadButton.disabled = false;
    }
  }

  sizeSelect.append(...SIZES.map((s) => new Option(s, s)));
  sizeSelect.value = '14';
  fillFonts(PRESET_FONTS, DEFAULT_FONT);
  applyFont();

  let fontTouched = false;
  fontSelect.addEventListener('change', () => {
    fontTouched = true;
    applyFont();
    if (fontSelect.value === CUSTOM) customFont.focus();
  });
  customFont.addEventListener('input', applyFont);
  sizeSelect.addEventListener('change', applyFont);

  hasIpamj().then((found) => {
    if (found && !fontTouched) {
      fontSelect.value = IPAMJ_NAMES[0];
      applyFont();
    }
  });

  if ('queryLocalFonts' in window) {
    loadButton.hidden = false;
    loadButton.addEventListener('click', loadInstalledFonts);
  }

  // ---- 解析結果 ----

  function createRow(r) {
    const tr = document.createElement('tr');
    for (const value of [r.index, r.display, r.codePoint, r.block, r.category, r.utf8, r.utf16, r.note]) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    }
    tr.children[3].title = r.block; // 長い名前が省略されたときのため
    if (!r.isPlaceholder) tr.children[1].className = 'glyph';
    return tr;
  }

  // 長文でも固まらないよう、表示範囲とその前後の行だけを DOM に置き、残りは余白行の高さで表す。
  const ROW_HEIGHT = 30; // style.css の --row-height と同じ値
  const OVERSCAN = 50;
  let results = [];
  let shown = [-1, -1];

  function spacer(count) {
    const tr = document.createElement('tr');
    tr.className = 'spacer';
    tr.setAttribute('aria-hidden', 'true');
    const td = document.createElement('td');
    td.colSpan = 8;
    td.style.height = `${count * ROW_HEIGHT}px`;
    tr.append(td);
    return tr;
  }

  function drawVisible(force) {
    const first = Math.floor(resultPane.scrollTop / ROW_HEIGHT);
    const last = Math.min(results.length, first + Math.ceil(resultPane.clientHeight / ROW_HEIGHT) + 1);
    // 描画済みの範囲に収まっていれば何もしない
    if (!force && first >= shown[0] && last <= shown[1]) return;

    const start = Math.max(0, Math.min(first, results.length) - OVERSCAN);
    const end = Math.min(results.length, last + OVERSCAN);
    shown = [start, end];
    const nodes = results.slice(start, end).map(createRow);
    if (start > 0) nodes.unshift(spacer(start));
    if (end < results.length) nodes.push(spacer(results.length - end));
    rows.replaceChildren(...nodes);
  }

  function render() {
    results = MojiScope.analyze(input.value);
    drawVisible(true);
  }

  resultPane.addEventListener('scroll', () => drawVisible(false));
  new ResizeObserver(() => drawVisible(false)).observe(resultPane);
  input.addEventListener('input', render);
  render(); // 再読み込み時にブラウザーが復元した入力内容も反映する
})();
