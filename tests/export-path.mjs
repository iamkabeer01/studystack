// Map a hosted URL to a file in the export and fail if it escapes the project.
import assert from 'node:assert/strict';
import {basePath} from '../paths.mjs';

export function exportPath(url) {
  const {pathname} = new URL(url,'https://example.org');
  assert(pathname.startsWith(`${basePath}/`),`Link outside the site: ${url}`);
  return `out${decodeURIComponent(pathname.slice(basePath.length))}`;
}
