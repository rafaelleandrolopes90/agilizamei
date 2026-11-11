import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Plus, Loader2, FileText, AlertCircle, Send } from "lucide-react";
import { EmitirNfseDialog, NotaAcoes } from "@/components/nfse/NfseDialogs";
import Catalogo, { CONFIG_PRODUTOS, CONFIG_SERVICOS } from "@/components/notas/Catalogo";
import EmitirNfeDialog from "@/components/nfe/EmitirNfeDialog";
import NfeAcoes from "@/components/nfe/NfeAcoes";
import NfeConfigCard from "@/components/nfe/NfeConfigCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatCurrency, maskCpfCnpj } from "@/lib/validators";

const TIPOS = [
  {
    id: "NFS-e",
    nome: "NFS-e",
    desc: "Nota Fiscal de Serviços Eletrônica — para prestadores de serviços.",
    portal: "https://www.nfse.gov.br/EmissorNacional/Login",
    botao: "Abrir Emissor Web (gov.br)",
    emissaoDireta: true,
  },
  {
    id: "NF-e",
    nome: "NF-e",
    desc: "Nota Fiscal Eletrônica — venda de produtos, autorizada pela SEFAZ do seu estado.",
    portal: "https://www.nfe.fazenda.gov.br/portal/principal.aspx",
    botao: "Portal Nacional da NF-e",
    emissaoDireta: true,
  },
] as const;

type TipoId = typeof TIPOS[number]["id"];

const hojeISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const NotasFiscais = () => {
  const { user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<TipoId | null>(null);
  const [emitirOpen, setEmitirOpen] = useState(false);
  const [emitirNfeOpen, setEmitirNfeOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({ status: "Emitida", data_emissao: hojeISO() });

  useEffect(() => { document.title = "Nota Fiscal | TOTAL MEI"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("notas_fiscais").select("*").order("data_emissao", { ascending: false });
    setList(data || []); setLoading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !open) return;
    setSaving(true);
    const valor = parseFloat(String(form.valor).replace(",", "."));
    const payload = { ...form, valor, tipo_nf: open, user_id: user.id };
    const { error } = await supabase.from("notas_fiscais").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Nota fiscal registrada"); setOpen(null);
    setForm({ status: "Emitida", data_emissao: hojeISO() });
    load();
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Nota Fiscal</h1>
        <p className="text-muted-foreground">Emita NFS-e e NF-e e cadastre seus serviços e produtos</p>
      </div>

      <Tabs defaultValue="NFS-e">
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full max-w-xl h-auto">
          {TIPOS.map(t => <TabsTrigger key={t.id} value={t.id}>{t.nome}</TabsTrigger>)}
          <TabsTrigger value="servicos">Serviços</TabsTrigger>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
        </TabsList>

        {TIPOS.map(t => {
          const itens = list.filter(n => (n.tipo_nf || "NFS-e") === t.id);
          return (
            <TabsContent key={t.id} value={t.id} className="mt-4 space-y-6">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{t.nome}</p>
                    <p className="text-sm text-muted-foreground">{t.desc}</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {"emissaoDireta" in t && (
                      <Button variant="hero" onClick={() => (t.id === "NF-e" ? setEmitirNfeOpen(true) : setEmitirOpen(true))}><Send className="w-4 h-4 mr-2" />Emitir {t.nome} pelo app</Button>
                    )}
                    <Button variant="outline" onClick={() => setOpen(t.id)}><Plus className="w-4 h-4 mr-2" />Registrar {t.nome}</Button>
                    <Button variant={"emissaoDireta" in t ? "outline" : "hero"} asChild><a href={t.portal} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />{t.botao}</a></Button>
                  </div>
                </CardContent>
              </Card>

              {t.id === "NF-e" && <NfeConfigCard />}

              {"aviso" in t && typeof (t as any).aviso === "string" && (
                <Card className="border-warning/30 bg-warning/5">
                  <CardContent className="pt-6 flex gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 text-warning shrink-0" />
                    <p>{(t as any).aviso as string}</p>
                  </CardContent>
                </Card>
              )}


              <Card>
                <CardHeader><CardTitle>Histórico de {t.nome}</CardTitle></CardHeader>
                <CardContent>
                  {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
                    itens.length === 0 ? <p className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2"><FileText className="w-10 h-10 opacity-40" />Nenhuma {t.nome} registrada</p> :
                    <div className="space-y-2">
                      {itens.map(n => (
                        <div key={n.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30">
                          <div>
                            <p className="font-medium">NF {n.numero_nf} • {n.tomador}</p>
                            <p className="text-xs text-muted-foreground">{new Date(n.data_emissao + "T00:00:00").toLocaleDateString("pt-BR")} • {n.descricao_servico}</p>
                            {n.mensagem_erro && <p className="text-xs text-destructive mt-1">{n.mensagem_erro}</p>}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap justify-end">
                            {n.tipo_nf === "NF-e" ? <NfeAcoes nota={n} onChange={load} /> : <NotaAcoes nota={n} onChange={load} />}
                            <span className="font-semibold">{formatCurrency(Number(n.valor))}</span>
                            <Badge variant={n.status === "Emitida" ? "default" : n.status === "Cancelada" ? "destructive" : "secondary"}>{n.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
        <TabsContent value="servicos" className="mt-4"><Catalogo config={CONFIG_SERVICOS} /></TabsContent>
        <TabsContent value="produtos" className="mt-4"><Catalogo config={CONFIG_PRODUTOS} /></TabsContent>
      </Tabs>

      <Dialog open={open !== null} onOpenChange={v => !v && setOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Registrar {open}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Número da NF *</Label><Input value={form.numero_nf || ""} onChange={e => setForm({ ...form, numero_nf: e.target.value })} required /></div>
              <div><Label>Data de emissão *</Label><Input type="date" value={form.data_emissao || ""} onChange={e => setForm({ ...form, data_emissao: e.target.value })} required /></div>
            </div>
            <div><Label>Tomador / Destinatário *</Label><Input value={form.tomador || ""} onChange={e => setForm({ ...form, tomador: e.target.value })} required /></div>
            <div><Label>CNPJ/CPF do tomador</Label><Input value={form.cnpj_cpf_tomador || ""} onChange={e => setForm({ ...form, cnpj_cpf_tomador: maskCpfCnpj(e.target.value) })} /></div>
            <div><Label>Descrição do serviço/produto *</Label><Textarea value={form.descricao_servico || ""} onChange={e => setForm({ ...form, descricao_servico: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Valor (R$) *</Label><Input type="number" step="0.01" value={form.valor || ""} onChange={e => setForm({ ...form, valor: e.target.value })} required /></div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Emitida", "Cancelada", "Aguardando Aprovação"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Notas com status "Emitida" são automaticamente somadas ao seu faturamento anual MEI.</p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(null)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <EmitirNfseDialog open={emitirOpen} onOpenChange={setEmitirOpen} onDone={load} />
      <EmitirNfeDialog open={emitirNfeOpen} onOpenChange={setEmitirNfeOpen} onDone={load} />
    </DashboardLayout>
  );
};

export default NotasFiscais;
