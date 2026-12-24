# MojiScope Web

MojiScope Web is the browser version of MojiScope, a Windows desktop tool for inspecting text character by character. Type or paste any text to see each character's code point, Unicode block, general category, UTF-8 and UTF-16LE bytes, and any attached variation selector (IVS). The user interface is in Japanese.

**[Open MojiScope Web](https://ytmknd.github.io/MojiScopeWeb/)**

## Usage

Open the [hosted version](https://ytmknd.github.io/MojiScopeWeb/), or download the files and open `index.html` in a browser. There is nothing to install or build.

To host it, put `index.html`, `style.css`, `blocks.js`, `analyzer.js`, and `app.js` in the same folder on any static web server. No server-side code is needed.

Your text is processed entirely in the browser and is never sent anywhere.

## Fonts

- If IPAmj Mincho (IPAmj明朝) is installed, it is selected automatically at startup. Otherwise, Yu Gothic UI is used.
- To use a font that is not in the list, choose "フォント名を直接入力…" and type its name.
- In desktop Chrome and Edge, the "インストール済みフォントを読み込む" button lists the fonts installed on your device. The browser asks for permission first. If you host the app, serve it over HTTPS, or this button will not be available.
- The preset list may include fonts you don't have. Those are displayed in a fallback font.

## Unicode blocks

Block ranges follow the official Unicode 17.0 [`Blocks.txt`](https://www.unicode.org/Public/17.0.0/ucd/Blocks.txt). Blocks common in Japanese text have Japanese names, and all others use their official English names. Code points outside every block are shown as "ブロックなし" (no block).

## Differences from the desktop version

- **Block names:** The desktop version uses a simplified table that groups some blocks together and mislabels others, such as CJK Extensions C and later, newer emoji, and hentaigana. This version uses the official ranges, so block names can differ.
- **Character column:** Characters are shown in the selected font, including any variation selector.
- **Unpaired surrogates:** These are listed as normal rows instead of causing an error.
- **Variation selector notation:** U+FE00–U+FE0F are written as `U+FE0F`, not `U+0FE0F`.
- **Category names:** The Japanese name for category Pe is corrected to "閉じ句読点".
- **Unicode version:** General categories depend on the Unicode version your browser supports, so results for recently added characters can differ.
- **Long text:** Only the visible rows are rendered, so the browser's find-in-page and select-all do not reach off-screen rows.
- **Line breaks:** Browsers convert all line breaks in the input box to LF.

## Tests

With Node.js installed, run:

```bash
node --test
```

## License

[MIT License](LICENSE)
