import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const esc = v => typeof v === 'string' ? v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : v;
const isEmail = v => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const {
    jmeno, email, telefon, paket, promokod, sluzba,
    maSeoWeb, seoUrl, seoObor, seoZakaznik, seoCil, seoPaket,
    appVelikost, appFunkce, appPopis
  } = Object.fromEntries(Object.entries(req.body || {}).map(([k, v]) => [k, esc(v)]));

  const paketLabels = {
    basic: 'A · Basic',
    business: 'B · Business',
    premium: 'C · Premium',
    nevim: 'Ještě neví',
    'seo-zaklad': 'SEO · Základ (4 990 Kč/měs.)',
    'seo-rust': 'SEO · Růst (9 990 Kč/měs.)',
    'seo-pro': 'SEO · Pro (19 990 Kč/měs.)',
    'seo-premium': 'SEO · Premium (49 990 Kč/měs.)',
  };

  const cilLabels = {
    navstevnost: 'Více návštěvníků',
    poptavky: 'Více poptávek',
    pozice: 'Lepší pozice na Google',
  };

  const funkceLabels = {
    dochazka: 'Docházka', vykonnost: 'Výkonnost', vydelky: 'Výdělky',
    smeny: 'Směny', zakazky: 'Zakázky', sklad: 'Sklad',
  };

  const jeSeo = sluzba === 'seo';
  const jeApp = sluzba === 'app';
  const typ = jeApp
    ? { predmet: 'Poptávka systému', stitek: 'SYSTÉM', barva: '#1d4ed8', nadpis: 'Nová poptávka interního systému' }
    : jeSeo
      ? { predmet: 'SEO poptávka', stitek: 'SEO', barva: '#1a6e3a', nadpis: 'Nová SEO poptávka' }
      : { predmet: 'Nová poptávka', stitek: 'WEB', barva: '#E83A3A', nadpis: 'Nová poptávka z webu' };

  const webRadky = `
    <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555;width:160px">Balíček</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${paketLabels[paket] || '—'}</td></tr>
    <tr><td style="padding:10px 0;color:#555">Promo kód</td><td style="padding:10px 0;font-weight:600;color:${promokod ? '#E83A3A' : '#aaa'}">${promokod || '—'}</td></tr>
  `;

  const seoRadky = `
    <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555;width:160px">Paušál</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${paketLabels[seoPaket] || '—'}</td></tr>
    <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">Má web?</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${maSeoWeb === 'ano' ? 'Ano' : 'Ne'}</td></tr>
    ${maSeoWeb === 'ano' ? `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">URL webu</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${seoUrl || '—'}</td></tr>` : ''}
    <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">Obor</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${seoObor || '—'}</td></tr>
    <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">Zákazník</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${seoZakaznik || '—'}</td></tr>
    <tr><td style="padding:10px 0;color:#555">Cíl</td><td style="padding:10px 0;font-weight:600">${cilLabels[seoCil] || '—'}</td></tr>
  `;

  const bunka = 'padding:10px 0;border-bottom:1px solid #eee';
  const appRadky = [
    ['Zaměstnanců', appVelikost],
    ['Co má umět', String(appFunkce || '').split(',').map(f => funkceLabels[f]).filter(Boolean).join(', ')],
    ['Popis', appPopis],
    ['Promo kód', promokod],
  ].map(([k, v]) => `<tr><td style="${bunka};color:#555;width:160px;vertical-align:top">${k}</td><td style="${bunka};font-weight:600">${v || '—'}</td></tr>`).join('');

  const poznamka = jeSeo || jeApp
    ? `<div style="margin-top:28px;padding:16px;background:#FFF5F5;border-radius:8px;font-size:14px;color:#555">${typ.predmet} — klient čeká na kontakt do 24 hodin.</div>`
    : `<div style="margin-top:28px;padding:16px;background:#FFF5F5;border-radius:8px;font-size:14px;color:#555">Klient byl přesměrován na dotazník — výsledky přijdou v dalším e-mailu.</div>`;

  try {
    const { error } = await resend.emails.send({
      // Doména maxxweb.cz není v Resendu ověřená → testovací odesílatel Resendu,
      // který smí posílat jen na e-mail účtu (maxxweb@outlook.cz).
      from: 'maxxweb web <onboarding@resend.dev>',
      to: ['maxxweb@outlook.cz'],
      ...(isEmail(email) ? { reply_to: email.trim() } : {}),
      subject: `📩 ${typ.predmet} – ${req.body.jmeno}${promokod ? ` [${req.body.promokod}]` : ''}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#1A1A1A">
          <div style="background:#1A1A1A;padding:24px 32px;border-radius:12px 12px 0 0">
            <span style="font-size:22px;font-weight:800;color:white">maxx<span style="color:#E83A3A">web</span></span>
            <span style="margin-left:12px;font-size:12px;font-weight:600;background:${typ.barva};color:white;padding:3px 10px;border-radius:100px;vertical-align:middle">${typ.stitek}</span>
          </div>
          <div style="background:#f9f9f9;padding:32px;border-radius:0 0 12px 12px;border:1px solid #eee">
            <h2 style="margin:0 0 24px;font-size:20px">${typ.nadpis}</h2>
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555;width:160px">Jméno</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${jmeno}</td></tr>
              <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">E-mail</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600"><a href="mailto:${email}" style="color:#E83A3A">${email}</a></td></tr>
              <tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#555">Telefon</td><td style="padding:10px 0;border-bottom:1px solid #eee;font-weight:600">${telefon || '—'}</td></tr>
              ${jeApp ? appRadky : jeSeo ? seoRadky : webRadky}
            </table>
            ${poznamka}
          </div>
        </div>
      `,
    });
    if (error) throw error;
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Chyba při odesílání emailu.', detail: err?.message });
  }
}

