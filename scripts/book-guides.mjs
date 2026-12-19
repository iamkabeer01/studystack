// Render the three illustrated motion-guide pictures for each printed lesson.
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc');
await swc.loadBindings();
const {code} = await swc.transform(fs.readFileSync('components/Picture.js','utf8'),{filename:'Picture.js',
  jsc:{target:'es2022',parser:{syntax:'ecmascript',jsx:true},transform:{react:{runtime:'automatic'}}},module:{type:'es6'}});
fs.mkdirSync('.book',{recursive:true});
fs.writeFileSync('.book/Picture.mjs',code);
const {default:Picture} = await import('../.book/Picture.mjs');

export const picture = name => renderToStaticMarkup(createElement(Picture,{name}));
