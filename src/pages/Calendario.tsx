import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Loader2, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TIPOS = ["Pagamento de Conta", "Reunião com Cliente", "Entrega de Serviço", "Prazo Fiscal", "Outro"];
const CORES: Record<string, string> = {
  Vermelho: "bg-destructive", Laranja: "bg-orange-500", Amarelo: "bg-yellow-500",
  Verde: "bg-success", Azul: "bg-primary", Roxo: "bg-purple-500",
};

// próximo dia útil simples (pula sábado/domingo)
const proxDiaUtil = (d: Date) => {
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
};

const pad = (n: number) => String(n).padStart(2, "0");
/** Data local AAAA-MM-DD (toISOString usa UTC e pode virar o dia à noite). */
const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Datas em que um lembrete acontece dentro de [ini, fim], aplicando a opção "Repetir". */
const ocorrencias = (l: { data: string; recorrencia?: string | null }, ini: string, fim: string): string[] => {
  const rec = l.recorrencia || "Não repetir";
  if (rec === "Não repetir") return l.data >= ini && l.data <= fim ? [l.data] : [];
  const base = new Date(l.data + "T00:00:00");
  const out: string[] = [];
  for (let n = 0; n < 5000; n++) {
    let d: Date;
    if (rec === "Diariamente") d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
    else if (rec === "Semanalmente") d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7 * n);
    else if (rec === "Mensalmente") {
      // Dia 31 em mês curto cai no último dia do mês.
      const ultimo = new Date(base.getFullYear(), base.getMonth() + n + 1, 0).getDate();
      d = new Date(base.getFullYear(), base.getMonth() + n, Math.min(base.getDate(), ultimo));
    } else d = new Date(base.getFullYear() + n, base.getMonth(), base.getDate());
    const iso = isoLocal(d);
    if (iso > fim) break;
    if (iso >= ini) out.push(iso);
  }
  return out;
};

const eventosAuto = (year: number) => {
  const lista: any[] = [];
  for (let m = 0; m < 12; m++) {
    const d = proxDiaUtil(new Date(year, m, 20));
    lista.push({ id: `das-${year}-${m}`, titulo: "Vencimento DAS", data: isoLocal(d), cor: "Vermelho", tipo: "Prazo Fiscal", auto: true });
  }
  lista.push({ id: `dasn-${year}`, titulo: "Declaração Anual DASN-SIMEI", data: `${year}-05-31`, cor: "Laranja", tipo: "Prazo Fiscal", auto: true });
  return lista;
};

const Calendario = () => {
  const { user } = useAuth();
  const [cur, setCur] = useState(new Date());
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({ tipo: "Outro", recorrencia: "Não repetir", cor: "Azul" });

  useEffect(() => { document.title = "Calendário | MEI HUB"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("lembretes").select("*").order("data");
    setList(data || []); setLoading(false);
  };

  // Expande os lembretes recorrentes no período exibido e nos próximos 60 dias.
  const hojeIso = isoLocal(new Date());
  const todos = useMemo(() => {
    const ini = isoLocal(new Date(cur.getFullYear(), cur.getMonth(), 1));
    const fimMes = isoLocal(new Date(cur.getFullYear(), cur.getMonth() + 1, 0));
    const fimProx = isoLocal(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 60));
    const inicio = ini < hojeIso ? ini : hojeIso;
    const fim = fimMes > fimProx ? fimMes : fimProx;
    const anos = new Set([cur.getFullYear(), new Date().getFullYear(), Number(fim.slice(0, 4))]);
    const lembretes = list.flatMap(l => ocorrencias(l, inicio, fim).map(data => ({ ...l, data, auto: false, chave: `${l.id}-${data}` })));
    return [...lembretes, ...[...anos].flatMap(eventosAuto).map(e => ({ ...e, chave: `${e.id}-${e.data}` }))];
  }, [list, cur, hojeIso]);

  const ano = cur.getFullYear(), mes = cur.getMonth();
  const primDia = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const cells: (number | null)[] = Array(primDia).fill(null).concat(Array.from({ length: totalDias }, (_, i) => i + 1));

  const eventosNoDia = (dia: number) => {
    const iso = `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    return todos.filter(e => e.data === iso);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("lembretes").insert({ ...form, user_id: user.id });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Lembrete criado"); setOpen(false);
    setForm({ tipo: "Outro", recorrencia: "Não repetir", cor: "Azul" }); load();
  };

  const removerLembrete = async (id: string) => {
    const { error } = await supabase.from("lembretes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Lembrete excluído"); load();
  };

  const proximos = todos
    .filter(e => e.data >= hojeIso)
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 7);

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Calendário</h1>
          <p className="text-muted-foreground">Eventos, lembretes e prazos fiscais</p>
        </div>
        <Button variant="hero" onClick={() => setOpen(true)}><Plus className="w-4 h-4 mr-2" />Novo lembrete</Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="capitalize">{cur.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</CardTitle>
              <div className="flex gap-1">
                <Button size="icon" variant="outline" onClick={() => setCur(new Date(ano, mes - 1, 1))}><ChevronLeft className="w-4 h-4" /></Button>
                <Button size="sm" variant="outline" onClick={() => setCur(new Date())}>Hoje</Button>
                <Button size="icon" variant="outline" onClick={() => setCur(new Date(ano, mes + 1, 1))}><ChevronRight className="w-4 h-4" /></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-2">
              {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <div key={i} className="font-semibold py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                const evs = d ? eventosNoDia(d) : [];
                const hoje = d && new Date().toDateString() === new Date(ano, mes, d).toDateString();
                const ehDiaDAS = d === 20;
                const ehDASN = d === 31 && mes === 4; // 31 de maio
                return (
                  <div key={i} className={cn(
                    "aspect-square p-1 rounded-md border text-xs relative group",
                    !d && "border-transparent",
                    d && "border-border hover:bg-muted/50",
                    hoje && "bg-primary/10 border-primary"
                  )}>
                    {d && (<>
                      <div className={cn("font-semibold", hoje && "text-primary")}>{d}</div>
                      {ehDiaDAS && (
                        <div className="mt-0.5 inline-block px-1.5 py-0.5 rounded bg-destructive text-destructive-foreground text-[9px] font-bold leading-none" title="Vencimento da Guia DAS">
                          DAS
                        </div>
                      )}
                      {ehDASN && (
                        <div className="mt-0.5 inline-block px-1.5 py-0.5 rounded bg-warning text-warning-foreground text-[9px] font-bold leading-none" title="Declaração Anual DASN-SIMEI">
                          DASN
                        </div>
                      )}
                      <div className="flex flex-wrap gap-0.5 mt-1">
                        {evs.filter(e => !e.titulo?.includes("DAS") && !e.titulo?.includes("DASN")).slice(0, 3).map((e, j) => <span key={j} className={cn("w-1.5 h-1.5 rounded-full", CORES[e.cor] || "bg-primary")} />)}
                      </div>
                    </>)}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Próximos eventos</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
              proximos.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum evento próximo</p> :
              <div className="space-y-3">
                {proximos.map(e => (
                  <div key={e.chave} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <span className={cn("w-2 h-2 rounded-full mt-2 shrink-0", CORES[e.cor] || "bg-primary")} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{e.titulo}</p>
                      <p className="text-xs text-muted-foreground">{new Date(e.data + "T00:00:00").toLocaleDateString("pt-BR")}</p>
                    </div>
                    {e.auto ? (
                      <Badge variant="outline" className="text-xs">Auto</Badge>
                    ) : (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive"><Trash2 className="w-4 h-4" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader><AlertDialogTitle>Excluir lembrete?</AlertDialogTitle><AlertDialogDescription>{e.recorrencia && e.recorrencia !== "Não repetir" ? "Este lembrete se repete e será excluído em todas as datas. " : ""}Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
                          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => removerLembrete(e.id)}>Excluir</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                ))}
              </div>
            }
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo lembrete</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Título *</Label><Input value={form.titulo || ""} onChange={e => setForm({ ...form, titulo: e.target.value })} required /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Data *</Label><Input type="date" value={form.data || ""} onChange={e => setForm({ ...form, data: e.target.value })} required /></div>
              <div><Label>Hora</Label><Input type="time" value={form.hora || ""} onChange={e => setForm({ ...form, hora: e.target.value })} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Tipo</Label>
                <Select value={form.tipo} onValueChange={v => setForm({ ...form, tipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TIPOS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Cor</Label>
                <Select value={form.cor} onValueChange={v => setForm({ ...form, cor: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.keys(CORES).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Repetir</Label>
              <Select value={form.recorrencia} onValueChange={v => setForm({ ...form, recorrencia: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Não repetir", "Diariamente", "Semanalmente", "Mensalmente", "Anualmente"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Descrição</Label><Textarea value={form.descricao || ""} onChange={e => setForm({ ...form, descricao: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Calendario;
