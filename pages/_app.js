// Shared typography, theme and metadata.
import Head from 'next/head';
import {siteUrl} from '../paths.mjs';
import '../styles/global.css';
import '../styles/bank.css';
import '../styles/lesson.css';
import '../styles/motion.css';
import '../styles/library.css';

export default function App({Component,pageProps}) {
  return <>
    <Head>
      <link rel="icon" href={siteUrl('logo.svg')}/>
      <link rel="preload" href={siteUrl('inter.ttf')} as="font" type="font/ttf" crossOrigin="anonymous"/>
      <style>{`@font-face{font-family:Inter;src:url(${siteUrl('inter.ttf')}) format('truetype');font-weight:100 900;font-display:swap}`}</style>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
    </Head>
    <Component {...pageProps}/>
  </>;
}
