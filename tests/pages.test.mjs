// Ensure the library and dashboards work at both a domain root and a project URL.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {basePath} from '../paths.mjs';
import {catalog} from '../catalog.mjs';
import {exportPath} from './export-path.mjs';

test('Static indexes load assets and link within the configured base path',()=>{
  for(const file of ['index.html',...catalog.map(c=>`${c.slug}.html`)]) {
    const html = fs.readFileSync(`out/${file}`,'utf8');
    assert(html.includes(`url(${basePath}/inter.ttf)`),file);
    assert(html.includes(`src="${basePath}/_next/`),file);
    for(const [,link] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g))
      assert(fs.existsSync(exportPath(link)),`${file}: ${link}`);
  }
});
