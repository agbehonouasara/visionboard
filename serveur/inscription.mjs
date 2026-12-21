import { randomBytes, randomInt } from 'node:crypto';
import nodemailer from 'nodemailer';

const minute = 60_000;
const jeton = () => randomBytes(32).toString('hex');

export function creerEnvoi(env) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM } = env;
  const port = Number(env.SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_FROM || ![465, 587].includes(port)) return null;
  const smtp = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000
  });
  return async (email, code) => {
    await smtp.sendMail({
      from: SMTP_FROM, to: { name: '', address: email },
      subject: 'Vision Board — inscription',
      text: code
        ? `Ton code de vérification est ${code}. Il est valable 20 minutes. Ne le partage avec personne. Si tu n’as pas demandé ce code, ignore ce message.`
        : 'Tu as déjà un compte Vision Board. Connecte-toi avec ton mot de passe habituel. Si tu n’as pas demandé cette inscription, ignore ce message.'
    });
  };
}

export function creerInscriptions(envoyerMail) {
  const demandes = new Map();
  const envois = [];

  async function demander(email, existe) {
    if (!envoyerMail) return { statut: 502 };
    const maintenant = Date.now();
    for (const [adresse, entree] of demandes) {
      if (!entree.enCours && entree.fin <= maintenant) demandes.delete(adresse);
    }
    while (envois.length && envois[0] <= maintenant - minute) envois.shift();
    const entree = demandes.get(email) ?? { envois: [], fin: maintenant + 20 * minute };
    entree.envois = entree.envois.filter(date => date > maintenant - 20 * minute);
    if (entree.enCours || entree.envois.at(-1) > maintenant - minute ||
        entree.envois.length >= 3 || envois.length >= 60) return { statut: 429 };
    envois.push(maintenant);
    entree.envois.push(maintenant);
    entree.enCours = true;
    demandes.set(email, entree);
    let code = null;
    if (!existe) {
      do { code = String(randomInt(1000)).padStart(3, '0'); } while (code === entree.code);
    }
    try {
      await envoyerMail(email, code);
      Object.assign(entree, {
        demande: jeton(), code, essais: 3, preuve: null, fin: Date.now() + 20 * minute
      });
      return { statut: 200, demande: entree.demande };
    } catch {
      return { statut: 502 };
    } finally {
      entree.enCours = false;
    }
  }

  function verifier(email, demande, code) {
    const entree = demandes.get(email);
    if (!entree?.code || entree.fin <= Date.now() || entree.demande !== demande ||
        entree.essais <= 0 || entree.enCours) return null;
    entree.essais--;
    if (code !== entree.code) return null;
    entree.code = null;
    entree.preuve = jeton();
    entree.fin = Date.now() + 10 * minute;
    return entree.preuve;
  }

  function autorise(email, preuve) {
    const entree = demandes.get(email);
    return !!entree?.preuve && entree.preuve === preuve && entree.fin > Date.now() && !entree.enCours;
  }

  return { demander, verifier, autorise, terminer: email => demandes.delete(email) };
}
