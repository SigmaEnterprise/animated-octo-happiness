import { readFileSync, writeFileSync } from 'fs';

// Read the source 404.html template
const template = readFileSync('404.html', 'utf-8');

// Read the built index.html to extract the asset paths
const indexHtml = readFileSync('dist/index.html', 'utf-8');

// Extract the script and stylesheet tags from the built index.html
const scriptMatch = indexHtml.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/);
const styleMatches = [...indexHtml.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];

if (!scriptMatch) {
  console.error('Could not find script tag in index.html');
  process.exit(1);
}

const scriptSrc = scriptMatch[1];
const styleSrcs = styleMatches.map(match => match[1]);

// Build the asset tags
const styleTags = styleSrcs.map(href => `<link rel="stylesheet" crossorigin href="${href}">`).join('\n    ');
const scriptTag = `<script type="module" crossorigin src="${scriptSrc}"></script>`;

// Replace the development script tag with production tags
const output = template.replace(
  '<script type="module" src="/src/main.tsx"></script>',
  `${scriptTag}\n    ${styleTags}`
);

// Write the 404.html to dist
writeFileSync('dist/404.html', output);

console.log('✓ Generated dist/404.html without prerendered content');
