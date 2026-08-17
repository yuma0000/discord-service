import { Resvg } from '@resvg/resvg-js';
import { hsvToRgb } from './utils-color.js';

function renderSvgToPngBuffer(svgString) {
  const resvg = new Resvg(svgString, {
    fitTo: { mode: 'width', value: 400 },
  });
  const pngData = resvg.render();
  return pngData.asPng();
}

export async function handleSvgCreation(interaction) {
  const options = interaction.data.options || [];
  const textOpt = options.find(o => o.name === 'text');
  const svgContent = textOpt ? textOpt.value : '';

  try {
    const pngBuffer = renderSvgToPngBuffer(svgContent);
    return {
      file: {
        name: 'output.png',
        buffer: pngBuffer,
        type: 'image/png'
      }
    };
  } catch (e) {
    console.error(e);
    return { text: "SVGが作成出来ませんでした。" };
  }
}

export async function handleMiqContextMenu(interaction) {
  const resolvedMessages = interaction.data.resolved?.messages || {};
  const targetMessage = Object.values(resolvedMessages)[0];
  if (!targetMessage) return { text: "メッセージが取得できませんでした。" };

  try {
    const lines = (targetMessage.content || '').split('\n');
    const fontName = "sans-serif";
    const h = Math.random();

    let textSvg = "";
    lines.forEach((line, i) => {
      const y = 80 + (i * 24 * 1.4);
      textSvg += `<text x="50%" y="${y}" text-anchor="middle" font-size="24" font-family="${fontName}" fill="#dddddd">${line}</text>`;
    });

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
    <svg width="100%" height="100%" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="100%" height="100%" fill="black" />
      <text x="10" y="50" font-size="32" fill="#ddd">ウェブマニア公認鯖</text>
      <circle cx="200" cy="230" r="150" fill="#006" />
      ${textSvg}
      <text x="380" y="380" text-anchor="end" font-size="14" fill="#777">まにまにあ</text>
    </svg>`;

    const pngBuffer = renderSvgToPngBuffer(svg);
    return {
      file: {
        name: 'miq.png',
        buffer: pngBuffer,
        type: 'image/png'
      }
    };
  } catch (e) {
    console.error(e);
    return { text: "MiQが作成出来ませんでした。" };
  }
}