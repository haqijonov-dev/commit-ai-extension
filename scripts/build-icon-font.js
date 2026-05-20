const fs = require('fs');
const path = require('path');
const potrace = require('potrace');
const svg2ttf = require('svg2ttf');
const ttf2woff = require('ttf2woff');

const PNG_PATH = path.join(__dirname, '..', 'resources', 'icon.png');
const WOFF_PATH = path.join(__dirname, '..', 'resources', 'icon.woff');

const UNITS_PER_EM = 1000;
const ASCENT = 850;
const DESCENT = -150;
const SOURCE_SIZE = 512;

potrace.trace(PNG_PATH, { threshold: 128, turdSize: 2 }, (err, svg) => {
	if (err) {
		console.error('Trace error:', err);
		process.exit(1);
	}

	const pathMatch = svg.match(/<path[^>]*d="([^"]+)"/);
	if (!pathMatch) {
		console.error('Could not extract path from SVG');
		process.exit(1);
	}

	const rawPath = pathMatch[1];
	const transformedPath = transformPath(rawPath);

	const svgFont = `<?xml version="1.0" standalone="no"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg">
<defs>
<font id="commitAi" horiz-adv-x="${UNITS_PER_EM}">
<font-face font-family="commit-ai-icons" units-per-em="${UNITS_PER_EM}" ascent="${ASCENT}" descent="${DESCENT}" />
<missing-glyph horiz-adv-x="${UNITS_PER_EM}" />
<glyph glyph-name="commitAi" unicode="&#xE001;" horiz-adv-x="${UNITS_PER_EM}" d="${transformedPath}" />
</font>
</defs>
</svg>`;

	const ttf = svg2ttf(svgFont, { description: 'Commit AI icon font' });
	const woff = ttf2woff(Buffer.from(ttf.buffer));

	fs.writeFileSync(WOFF_PATH, Buffer.from(woff.buffer));
	console.log('Font created:', WOFF_PATH);
});

function transformPath(d) {
	const scale = UNITS_PER_EM / SOURCE_SIZE;
	return d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => {
		const nx = parseFloat(x) * scale;
		const ny = ASCENT - parseFloat(y) * scale;
		return `${nx.toFixed(2)} ${ny.toFixed(2)}`;
	});
}
