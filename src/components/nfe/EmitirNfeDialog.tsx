import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Search, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ESTADOS_BR, buscarCEP, buscarCNPJ, formatCurrency, maskCEP, maskCpfCnpj, onlyDigits, validarCNPJ, validarCPF } from "@/lib/validators";
import { chamarFuncao } from "./api";

interface Produto { id: string; nome: string; codigo: string | null; ncm: string | null; cfop: string | null; unidade: string | null; gtin: string | null; valor: number | null }
interface Cliente { id: string; nome: string; cpf_cnpj: string; inscricao_estadual: string | null; email: string | null; cep: string | null; logradouro: string | null; numero: string | null; complemento: string | null; bairro: string | null; cidade: string | null; estado: string | null }
interface Item { produto_id?: string; codigo: string; descricao: string; ncm: string; cfop: string; unidade: string; gtin?: string | null; quantidade: string; valor_unitario: string }
interface Destinatario { documento: string; nome: string; ie: string; email: string; cep: string; logradouro: string; numero: string; complemento: string; bairro: string; codigo_municipio: string; municipio: string; uf: string }

const PAGAMENTOS = [["17", "PIX"], ["01", "Dinheiro"], ["03", "Cartão de crédito"], ["04", "Cartão de débito"], ["15", "Boleto"], ["05", "Crédito loja"], ["90", "Sem pagamento"], ["99", "Outros"]];
const PRESENCA = [["1", "Venda presencial"], ["2", "Venda pela internet"], ["3", "Venda por telefone"], ["4", "Entrega em domicílio"], ["9", "Outros"]];
const destVazio: Destinatario = { documento: "", nome: "", ie: "", email: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", codigo_municipio: "", municipio: "", uf: "" };
const num = (s: string) => parseFloat(String(s).replace(",", ".")) || 0;

export default function EmitirNfeDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void }) {
  const [pronto, setPronto] = useState<{ ie: boolean; certificado: boolean } | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [dest, setDest] = useState<Destinatario>(destVazio);
  const [itens, setItens] = useState<Item[]>([]);
  const [tPag, setTPag] = useState("17");
  const [indPres, setIndPres] = useState("1");
  const [info, setInfo] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const [{ data: p }, { data: pr }, { data: cl }] = await Promise.all([
        supabase.from("profiles").select("inscricao_estadual, nfse_habilitada").eq("id", data.user.id).maybeSingle(),
        supabase.from("produtos").select("id, nome, codigo, ncm, cfop, unidade, gtin, valor").order("nome"),
        supabase.from("clientes").select("id, nome, cpf_cnpj, inscricao_estadual, email, cep, logradouro, numero, complemento, bairro, cidade, estado").order("nome"),
      ]);
      setPronto({ ie: !!onlyDigits(p?.inscricao_estadual || ""), certificado: !!p?.nfse_habilitada });
      setProdutos(pr || []); setClientes(cl || []);
    });
  }, [open]);

  const set = (k: keyof Destinatario, v: string) => setDest((d) => ({ ...d, [k]: v }));

  const preencherCep = async (cep: string, base: Partial<Destinatario> = {}) => {
    const r = await buscarCEP(cep);
    if (!r) return toast.error("CEP não encontrado");
    setDest((d) => ({
      ...d, ...base, cep: maskCEP(cep),
      logradouro: base.logradouro || r.logradouro || d.logradouro, bairro: base.bairro || r.bairro || d.bairro,
      municipio: r.cidade, uf: r.estado, codigo_municipio: r.ibge,
    }));
  };

  const escolherCliente = async (id: string) => {
    const c = clientes.find((x) => x.id === id);
    if (!c) return;
    const base = { documento: maskCpfCnpj(c.cpf_cnpj), nome: c.nome, ie: c.inscricao_estadual || "", email: c.email || "", logradouro: c.logradouro || "", numero: c.numero || "", complemento: c.complemento || "", bairro: c.bairro || "" };
    setDest((d) => ({ ...d, ...base }));
    if (onlyDigits(c.cep || "").length === 8) await preencherCep(c.cep!, base);
  };

  /** CNPJ do cliente: busca razão social e endereço na base pública da Receita. */
  const buscarDocumento = async () => {
    const d = onlyDigits(dest.documento);
    if (d.length !== 14) return;
    setBuscando(true);
    const r = await buscarCNPJ(d);
    setBuscando(false);
    if (!r) return toast.error("CNPJ não encontrado");
    const ext = r as unknown as { complemento?: string; codigo_municipio_ibge?: number; descricao_tipo_de_logradouro?: string };
    setDest((x) => ({
      ...x, nome: r.razao_social, email: r.email || x.email, cep: maskCEP(r.cep), logradouro: [ext.descricao_tipo_de_logradouro, r.logradouro].filter(Boolean).join(" "),
      numero: r.numero, complemento: ext.complemento || "", bairro: r.bairro, municipio: r.municipio, uf: r.uf,
      codigo_municipio: ext.codigo_municipio_ibge ? String(ext.codigo_municipio_ibge) : x.codigo_municipio,
    }));
  };

  const adicionarProduto = (id: string) => {
    const p = produtos.find((x) => x.id === id);
    if (!p) return;
    if (!p.ncm) return toast.error(`Cadastre o NCM do produto "${p.nome}" na aba Produtos.`);
    setItens((l) => [...l, {
      produto_id: p.id, codigo: p.codigo || "", descricao: p.nome, ncm: p.ncm!, cfop: p.cfop || "5102", unidade: p.unidade || "UN",
      gtin: p.gtin, quantidade: "1", valor_unitario: p.valor != null ? String(p.valor) : "",
    }]);
  };
  const mudarItem = (i: number, campo: keyof Item, v: string) => setItens((l) => l.map((x, j) => (j === i ? { ...x, [campo]: v } : x)));
  const total = itens.reduce((s, i) => s + Math.round(num(i.quantidade) * num(i.valor_unitario) * 100) / 100, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = onlyDigits(dest.documento);
    if (!(doc.length === 11 ? validarCPF(doc) : validarCNPJ(doc))) return toast.error("CPF/CNPJ do destinatário inválido");
    if (!dest.codigo_municipio) return toast.error("Informe o CEP do destinatário para identificar o município");
    if (!itens.length) return toast.error("Adicione pelo menos um produto");
    if (itens.some((i) => num(i.quantidade) <= 0 || num(i.valor_unitario) <= 0)) return toast.error("Confira quantidade e valor dos itens");
    setSaving(true);
    try {
      const { nota } = await chamarFuncao("nfe-emitir", {
        destinatario: { ...dest, documento: doc, cep: onlyDigits(dest.cep), uf: dest.uf.toUpperCase(), ie: onlyDigits(dest.ie) || null, email: dest.email || null, complemento: dest.complemento || null },
        itens: itens.map((i) => ({ codigo: i.codigo, descricao: i.descricao, ncm: i.ncm, cfop: i.cfop, unidade: i.unidade, gtin: i.gtin || null, quantidade: num(i.quantidade), valor_unitario: num(i.valor_unitario) })),
        t_pag: tPag, ind_pres: Number(indPres), informacoes: info || null,
      });
      if (nota.status === "Emitida") toast.success(`NF-e nº ${nota.numero_nf} autorizada pela SEFAZ!`);
      else if (nota.status === "Erro") toast.error(nota.mensagem_erro || "NF-e rejeitada");
      else toast.info(nota.mensagem_erro || "NF-e enviada. Acompanhe o status no histórico.");
      setDest(destVazio); setItens([]); setInfo(""); onOpenChange(false); onDone();
    } catch (err) { toast.error((err as Error).message); } finally { setSaving(false); }
  };

  const bloqueio = pronto && (!pronto.certificado || !pronto.ie);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Emitir NF-e (venda de produtos)</DialogTitle>
          <DialogDescription>A nota é autorizada na hora pela SEFAZ do seu estado.</DialogDescription>
        </DialogHeader>
        {bloqueio ? (
          <div className="text-sm text-muted-foreground space-y-2">
            {!pronto!.certificado && <p>Envie seu certificado digital A1 em <Link to="/dashboard/perfil" className="text-primary underline">Meu MEI</Link>.</p>}
            {!pronto!.ie && <p>Informe sua Inscrição Estadual no quadro "Configuração da NF-e" desta aba.</p>}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Destinatário</h3>
                {clientes.length > 0 && (
                  <Select onValueChange={escolherCliente}>
                    <SelectTrigger className="w-56"><SelectValue placeholder="Escolher cliente cadastrado" /></SelectTrigger>
                    <SelectContent>{clientes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                  </Select>
                )}
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <Label>CPF/CNPJ *</Label>
                  <div className="flex gap-1">
                    <Input value={dest.documento} onChange={(e) => set("documento", maskCpfCnpj(e.target.value))} onBlur={buscarDocumento} required />
                    {onlyDigits(dest.documento).length === 14 && <Button type="button" size="icon" variant="outline" onClick={buscarDocumento} disabled={buscando} aria-label="Buscar CNPJ">{buscando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}</Button>}
                  </div>
                </div>
                <div className="sm:col-span-2"><Label>Nome / Razão social *</Label><Input value={dest.nome} maxLength={60} onChange={(e) => set("nome", e.target.value)} required /></div>
                <div><Label>Inscrição Estadual</Label><Input value={dest.ie} placeholder="Se contribuinte" onChange={(e) => set("ie", e.target.value)} /></div>
                <div className="sm:col-span-2"><Label>E-mail</Label><Input type="email" value={dest.email} onChange={(e) => set("email", e.target.value)} /></div>
                <div><Label>CEP *</Label><Input value={dest.cep} onChange={(e) => { const v = maskCEP(e.target.value); set("cep", v); if (onlyDigits(v).length === 8) preencherCep(v); }} required /></div>
                <div className="sm:col-span-2"><Label>Logradouro *</Label><Input value={dest.logradouro} maxLength={60} onChange={(e) => set("logradouro", e.target.value)} required /></div>
                <div><Label>Número *</Label><Input value={dest.numero} onChange={(e) => set("numero", e.target.value)} required /></div>
                <div><Label>Complemento</Label><Input value={dest.complemento} onChange={(e) => set("complemento", e.target.value)} /></div>
                <div><Label>Bairro *</Label><Input value={dest.bairro} onChange={(e) => set("bairro", e.target.value)} required /></div>
                <div className="sm:col-span-2"><Label>Município</Label><Input value={dest.municipio} readOnly placeholder="Preenchido pelo CEP" /></div>
                <div>
                  <Label>UF</Label>
                  <Select value={dest.uf} onValueChange={(v) => set("uf", v)}>
                    <SelectTrigger><SelectValue placeholder="UF" /></SelectTrigger>
                    <SelectContent>{ESTADOS_BR.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Produtos</h3>
                {produtos.length > 0 ? (
                  <Select value="" onValueChange={adicionarProduto}>
                    <SelectTrigger className="w-56"><SelectValue placeholder="Adicionar produto" /></SelectTrigger>
                    <SelectContent>{produtos.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
                  </Select>
                ) : <span className="text-xs text-muted-foreground">Cadastre produtos na aba <strong>Produtos</strong>.</span>}
              </div>
              {itens.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum produto adicionado.</p> : (
                <div className="space-y-2">
                  {itens.map((it, i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-end p-2 rounded-lg bg-muted/30">
                      <div className="col-span-12 sm:col-span-5"><Label className="text-xs">Produto</Label><p className="text-sm font-medium truncate">{it.descricao}</p><p className="text-[11px] text-muted-foreground">NCM {it.ncm} • CFOP {it.cfop}</p></div>
                      <div className="col-span-4 sm:col-span-2"><Label className="text-xs">Qtd. ({it.unidade})</Label><Input type="number" step="0.0001" min="0.0001" value={it.quantidade} onChange={(e) => mudarItem(i, "quantidade", e.target.value)} /></div>
                      <div className="col-span-5 sm:col-span-3"><Label className="text-xs">Valor unit. (R$)</Label><Input type="number" step="0.01" min="0.01" value={it.valor_unitario} onChange={(e) => mudarItem(i, "valor_unitario", e.target.value)} /></div>
                      <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1">
                        <span className="text-sm font-semibold">{formatCurrency(Math.round(num(it.quantidade) * num(it.valor_unitario) * 100) / 100)}</span>
                        <Button type="button" size="icon" variant="ghost" className="text-destructive" onClick={() => setItens((l) => l.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </div>
                  ))}
                  <p className="text-right font-semibold">Total da nota: {formatCurrency(total)}</p>
                </div>
              )}
            </section>

            <section className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Forma de pagamento</Label>
                <Select value={tPag} onValueChange={setTPag}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PAGAMENTOS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tipo de venda</Label>
                <Select value={indPres} onValueChange={setIndPres}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRESENCA.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2"><Label>Informações complementares</Label><Textarea value={info} maxLength={2000} onChange={(e) => setInfo(e.target.value)} placeholder="Opcional (ex.: número do pedido)" /></div>
            </section>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving || pronto === null}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}<Plus className="w-4 h-4 mr-1" />Emitir NF-e</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
