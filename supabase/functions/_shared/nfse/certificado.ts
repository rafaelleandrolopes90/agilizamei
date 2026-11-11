// Certificado digital ICP-Brasil A1 (.pfx/.p12): leitura, cifragem para
// armazenamento e assinatura XMLDSig (enveloped) exigida pelo Sistema Nacional NFS-e.
import forge from "npm:node-forge@1.3.1";
import { comNamespace, NS_DSIG } from "./xml.ts";

export interface CertificadoA1 {
  chavePem: string; // chave privada RSA (PEM)
  certificadoPem: string; // certificado do titular (PEM)
  cadeiaPem: string; // titular + intermediárias (PEM), usada no mTLS
  cnpj: string | null;
  titular: string;
  validoDe: string;
  validoAte: string;
}

const OID_CNPJ = "2.16.76.1.3.3";

/** Extrai o CNPJ do certificado ICP-Brasil (CN "NOME:CNPJ" ou otherName OID 2.16.76.1.3.3). */
function extrairCnpj(cert: forge.pki.Certificate): string | null {
  const cn = String(cert.subject.getField("CN")?.value ?? "");
  const m = cn.match(/:(\d{14})$/);
  if (m) return m[1];
  const san = cert.getExtension("subjectAltName") as { value?: string } | null;
  if (san?.value) {
    const oidDer = forge.asn1.oidToDer(OID_CNPJ).getBytes();
    const i = san.value.indexOf(oidDer);
    if (i >= 0) {
      const d = san.value.slice(i + oidDer.length).match(/\d{14}/);
      if (d) return d[0];
    }
  }
  return null;
}

export function lerPfx(pfxBase64: string, senha: string): CertificadoA1 {
  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    const der = forge.util.decode64(pfxBase64);
    p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), false, senha);
  } catch {
    throw new Error("Não foi possível abrir o certificado. Confira o arquivo .pfx e a senha.");
  }
  const chaves = [
    ...(p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] ?? []),
    ...(p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] ?? []),
  ];
  const chave = chaves.find((b) => b.key)?.key as forge.pki.rsa.PrivateKey | undefined;
  if (!chave) throw new Error("O certificado não contém chave privada.");
  const certs = (p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] ?? [])
    .map((b: forge.pkcs12.Bag) => b.cert).filter(Boolean) as forge.pki.Certificate[];
  const titular = certs.find((c) => {
    const pub = c.publicKey as forge.pki.rsa.PublicKey;
    return pub.n?.equals(chave.n) && pub.e?.equals(chave.e);
  });
  if (!titular) throw new Error("Certificado do titular não encontrado no arquivo .pfx.");
  const outros = certs.filter((c) => c !== titular);

  return {
    chavePem: forge.pki.privateKeyToPem(chave),
    certificadoPem: forge.pki.certificateToPem(titular),
    cadeiaPem: [titular, ...outros].map((c) => forge.pki.certificateToPem(c)).join(""),
    cnpj: extrairCnpj(titular),
    titular: String(titular.subject.getField("CN")?.value ?? ""),
    validoDe: titular.validity.notBefore.toISOString(),
    validoAte: titular.validity.notAfter.toISOString(),
  };
}

// ---------- Cifragem AES-256-GCM para guardar o certificado no banco ----------

async function chaveCifragem(): Promise<CryptoKey> {
  const segredo = Deno.env.get("NFSE_CERT_SECRET");
  if (!segredo || segredo.length < 32) {
    throw new Error("Configuração pendente: defina o segredo NFSE_CERT_SECRET (mínimo 32 caracteres) nas Edge Functions.");
  }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(segredo));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function b64(u: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function cifrarCertificado(c: CertificadoA1): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = new TextEncoder().encode(JSON.stringify(c));
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chaveCifragem(), dados));
  return `v1:${b64(iv)}:${b64(cifrado)}`;
}

export async function decifrarCertificado(s: string): Promise<CertificadoA1> {
  const [v, iv, dados] = s.split(":");
  if (v !== "v1" || !iv || !dados) throw new Error("Certificado armazenado em formato inválido. Envie o certificado novamente.");
  try {
    const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await chaveCifragem(), unb64(dados));
    return JSON.parse(new TextDecoder().decode(plano));
  } catch (e) {
    if ((e as Error).message.startsWith("Configuração pendente")) throw e;
    throw new Error("Não foi possível ler o certificado armazenado. Envie o certificado novamente.");
  }
}

// ---------- Assinatura XMLDSig enveloped (C14N 1.0) ----------

export type AlgoritmoAssinatura = "sha1" | "sha256";

function algoritmo(alg?: AlgoritmoAssinatura) {
  const a = alg ?? ((Deno.env.get("NFSE_ASSINATURA_ALG") || "sha256").toLowerCase() === "sha1" ? "sha1" : "sha256");
  return a === "sha1"
    ? { md: () => forge.md.sha1.create(), sig: "http://www.w3.org/2000/09/xmldsig#rsa-sha1", dig: "http://www.w3.org/2000/09/xmldsig#sha1" }
    : { md: () => forge.md.sha256.create(), sig: "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256", dig: "http://www.w3.org/2001/04/xmlenc#sha256" };
}

const C14N = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
const ENVELOPED = "http://www.w3.org/2000/09/xmldsig#enveloped-signature";

/**
 * Assina o elemento `tagAssinada` (ex.: infDPS, infPedReg) identificado por `id`.
 * O XML precisa ter sido gerado por `el()` (já canônico) e o elemento assinado deve
 * ser filho direto da raiz, que declara o namespace padrão `ns`.
 * A <Signature> é inserida como último filho da raiz, como pedem os XSDs.
 * `alg`: NF-e/eventos da SEFAZ exigem RSA-SHA1 (MOC 7.0); a NFS-e usa SHA-256 por padrão.
 */
export function assinarXml(
  xml: string, tagAssinada: string, id: string, ns: string, cert: CertificadoA1, alg?: AlgoritmoAssinatura,
): string {
  const ALG = algoritmo(alg);
  const ini = xml.indexOf(`<${tagAssinada} `);
  const fimTag = `</${tagAssinada}>`;
  const fim = xml.indexOf(fimTag, ini);
  if (ini < 0 || fim < 0) throw new Error(`Elemento ${tagAssinada} não encontrado para assinatura.`);
  const elemento = xml.slice(ini, fim + fimTag.length);

  const mdRef = ALG.md();
  mdRef.update(forge.util.encodeUtf8(comNamespace(elemento, ns)));
  const digest = forge.util.encode64(mdRef.digest().getBytes());

  const signedInfo =
    `<SignedInfo>` +
    `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>` +
    `<SignatureMethod Algorithm="${ALG.sig}"></SignatureMethod>` +
    `<Reference URI="#${id}">` +
    `<Transforms><Transform Algorithm="${ENVELOPED}"></Transform><Transform Algorithm="${C14N}"></Transform></Transforms>` +
    `<DigestMethod Algorithm="${ALG.dig}"></DigestMethod>` +
    `<DigestValue>${digest}</DigestValue>` +
    `</Reference>` +
    `</SignedInfo>`;

  const chave = forge.pki.privateKeyFromPem(cert.chavePem) as forge.pki.rsa.PrivateKey;
  const mdSig = ALG.md();
  mdSig.update(forge.util.encodeUtf8(comNamespace(signedInfo, NS_DSIG)));
  const valor = forge.util.encode64(chave.sign(mdSig));

  const x509 = cert.certificadoPem.replace(/-----(BEGIN|END) CERTIFICATE-----|\s/g, "");
  const assinatura =
    `<Signature xmlns="${NS_DSIG}">${signedInfo}<SignatureValue>${valor}</SignatureValue>` +
    `<KeyInfo><X509Data><X509Certificate>${x509}</X509Certificate></X509Data></KeyInfo></Signature>`;

  const fechamentoRaiz = xml.lastIndexOf("</");
  return xml.slice(0, fechamentoRaiz) + assinatura + xml.slice(fechamentoRaiz);
}
