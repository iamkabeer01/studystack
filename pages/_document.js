// Apply the saved reading theme before first paint.
import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return <Html lang="en"><Head/><body>
    <script dangerouslySetInnerHTML={{__html:`try{document.documentElement.dataset.theme=localStorage.getItem('study-theme')||'light'}catch{}`}}/>
    <Main/><NextScript/>
  </body></Html>;
}
