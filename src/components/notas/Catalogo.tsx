import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Edit, Loader2, Package, Plus, Search, Trash2, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, onlyDigits } from "@/lib/validators";

type Registro = Record<string, string | number | null | undefined> & { id?: string; nome?: string; valor?: number | string | null };

interface CampoDef {
  nome: string;
  rotulo: string;
  placeholder?: string;
  /** Só dígitos com este tamanho exato (ex.: NCM 8, código de tributação 6). */
  digitos?: number;
  obrigatorio?: boolean;
  largo?: boolean;
  texto?: boolean;
}

interface Config {
  tabela: "servicos_cadastrados" | "produtos";
  titulo: string;
  descricao: string;
  singular: string;
  icone: typeof Wrench;
  campos: CampoDef[];
  resumo: (r: Registro) => string;
}

export const CONFIG_SERVICOS: Config = {
  tabela: "servicos_cadastrados",
  titulo: "Serviços cadastrados",
  descricao: "Cadastre os serviços que você presta. Na hora de emitir a NFS-e é só escolher o serviço e os dados vêm preenchidos.",
  singular: "serviço",
  icone: Wrench,
  campos: [
    { nome: "nome", rotulo: "Nome do serviço", placeholder: "Ex.: Manutenção de computadores", obrigatorio: true, largo: true },
    { nome: "descricao", rotulo: "Descrição na nota fiscal", placeholder: "Texto que vai na NFS-e", obrigatorio: true, largo: true, texto: true },
    { nome: "codigo_tributacao_nacional", rotulo: "Código de tributação nacional (LC 116)", placeholder: "6 dígitos, ex.: 010701", digitos: 6, obrigatorio: true },
    { nome: "valor", rotulo: "Valor padrão (R$)", placeholder: "0,00" },
  ],
  resumo: (r) => `Cód. ${r.codigo_tributacao_nacional || "—"}`,
};

export const CONFIG_PRODUTOS: Config = {
  tabela: "produtos",
  titulo: "Produtos cadastrados",
  descricao: "Cadastre os produtos que você vende, com NCM e unidade, para usar na NF-e e no controle de vendas.",
  singular: "produto",
  icone: Package,
  campos: [
    { nome: "nome", rotulo: "Nome do produto", placeholder: "Ex.: Camiseta algodão M", obrigatorio: true, largo: true },
    { nome: "codigo", rotulo: "Código interno (SKU)", placeholder: "Opcional" },
    { nome: "unidade", rotulo: "Unidade", placeholder: "UN, KG, CX…" },
    { nome: "ncm", rotulo: "NCM", placeholder: "8 dígitos", digitos: 8 },
    { nome: "cfop", rotulo: "CFOP padrão", placeholder: "Ex.: 5102", digitos: 4 },
    { nome: "gtin", rotulo: "Código de barras (GTIN/EAN)", placeholder: "Opcional" },
    { nome: "valor", rotulo: "Preço de venda (R$)", placeholder: "0,00" },
    { nome: "descricao", rotulo: "Descrição", placeholder: "Opcional", largo: true, texto: true },
  ],
  resumo: (r) => [r.codigo && `SKU ${r.codigo}`, r.ncm && `NCM ${r.ncm}`, r.unidade].filter(Boolean).join(" • ") || "—",
};

export default function Catalogo({ config }: { config: Config }) {
  const { user } = useAuth();
  const [itens, setItens] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [form, setForm] = useState<Registro | null>(null);
  const [saving, setSaving] = useState(false);
  const Icone = config.icone;

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from(config.tabela).select("*").order("nome");
    setItens((data || []) as Registro[]);
    setLoading(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [config.tabela]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form) return;
    for (const c of config.campos) {
      const v = String(form[c.nome] ?? "").trim();
      if (c.digitos && v && onlyDigits(v).length !== c.digitos) return toast.error(`${c.rotulo} deve ter ${c.digitos} dígitos`);
    }
    setSaving(true);
    const payload: Record<string, unknown> = { user_id: user.id };
    for (const c of config.campos) {
      const v = String(form[c.nome] ?? "").trim();
      if (c.nome === "valor") payload.valor = v ? parseFloat(v.replace(",", ".")) : null;
      else payload[c.nome] = c.digitos ? onlyDigits(v) || null : v || null;
    }
    const { error } = form.id
      ? await supabase.from(config.tabela).update(payload as never).eq("id", form.id)
      : await supabase.from(config.tabela).insert(payload as never);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} salvo`);
    setForm(null); load();
  };

  const excluir = async (id: string) => {
    const { error } = await supabase.from(config.tabela).delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Excluído"); load();
  };

  const t = busca.trim().toLowerCase();
  const filtrados = itens.filter((i) => !t || String(i.nome || "").toLowerCase().includes(t) || String(i.codigo || "").toLowerCase().includes(t));

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2"><Icone className="w-5 h-5 text-primary" />{config.titulo}</CardTitle>
          <CardDescription className="mt-1">{config.descricao}</CardDescription>
        </div>
        <Button variant="hero" onClick={() => setForm({})}><Plus className="w-4 h-4 mr-2" />Novo {config.singular}</Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {itens.length > 5 && (
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder={`Buscar ${config.singular}`} value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
        )}
        {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
          filtrados.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2">
              <Icone className="w-10 h-10 opacity-40" />{itens.length ? "Nada encontrado" : `Nenhum ${config.singular} cadastrado`}
            </p>
          ) : (
            <div className="space-y-2">
              {filtrados.map((i) => (
                <div key={i.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30">
                  <div className="min-w-0">
                    <p className="font-medium">{i.nome}</p>
                    <p className="text-xs text-muted-foreground truncate">{config.resumo(i)}{i.descricao && config.tabela === "servicos_cadastrados" ? ` • ${i.descricao}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-auto">
                    {i.valor != null && <span className="font-semibold mr-1">{formatCurrency(Number(i.valor))}</span>}
                    <Button size="icon" variant="ghost" onClick={() => setForm({ ...i, valor: i.valor != null ? String(i.valor) : "" })} aria-label="Editar"><Edit className="w-4 h-4" /></Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild><Button size="icon" variant="ghost" className="text-destructive" aria-label="Excluir"><Trash2 className="w-4 h-4" /></Button></AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader><AlertDialogTitle>Excluir {i.nome}?</AlertDialogTitle><AlertDialogDescription>As notas já emitidas não são afetadas.</AlertDialogDescription></AlertDialogHeader>
                        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => excluir(String(i.id))}>Excluir</AlertDialogAction></AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
      </CardContent>

      <Dialog open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{form?.id ? "Editar" : "Novo"} {config.singular}</DialogTitle></DialogHeader>
          {form && (
            <form onSubmit={salvar} className="grid sm:grid-cols-2 gap-4">
              {config.campos.map((c) => (
                <div key={c.nome} className={c.largo ? "sm:col-span-2" : ""}>
                  <Label>{c.rotulo}{c.obrigatorio && " *"}</Label>
                  {c.texto ? (
                    <Textarea value={String(form[c.nome] ?? "")} placeholder={c.placeholder} required={c.obrigatorio} maxLength={1000}
                      onChange={(e) => setForm({ ...form, [c.nome]: e.target.value })} />
                  ) : (
                    <Input value={String(form[c.nome] ?? "")} placeholder={c.placeholder} required={c.obrigatorio}
                      type={c.nome === "valor" ? "number" : "text"} step={c.nome === "valor" ? "0.01" : undefined} min={c.nome === "valor" ? "0" : undefined}
                      inputMode={c.digitos ? "numeric" : undefined} maxLength={c.digitos ? c.digitos + 4 : 150}
                      onChange={(e) => setForm({ ...form, [c.nome]: e.target.value })} />
                  )}
                </div>
              ))}
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancelar</Button>
                <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
