import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";

// Downloaded at build time and served from our own domain: no request to Google
// from readers' browsers, and size-adjusted fallbacks reduce the swap jump.
const sans = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const serif = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  return <>
  <Head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </Head>
  <style jsx global>{`
    :root {
      --font-sans: ${sans.style.fontFamily};
      --font-serif: ${serif.style.fontFamily};
    }
  `}</style>
  <Component {...pageProps} />
  </>
}
