import type { APIRoute } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { PDFDocument } from 'pdf-lib';
import { chromium } from 'playwright';
import Cv from '../components/Cv.astro';

export const GET: APIRoute = async ({ site }) => {
  const container = await AstroContainer.create();
  const portfolio = new URL(import.meta.env.BASE_URL, site).href;
  const html = await container.renderToString(Cv, { props: { portfolio } });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.setContent(html);
    const pdf = await page.pdf({ format: 'A4', tagged: true, printBackground: true });
    const pages = (await PDFDocument.load(pdf)).getPageCount();
    if (pages > 2) throw new Error(`CV is ${pages} pages long. Shorten it to two A4 pages before publishing.`);
    return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf' } });
  } finally {
    await browser.close();
  }
};
