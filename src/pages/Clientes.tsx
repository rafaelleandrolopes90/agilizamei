import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Trash2, Users as UsersIcon, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { maskCpfCnpj, maskCEP, maskTelefone, validarCPF, validarCNPJ, buscarCEP, ESTADOS_BR, onlyDigits } from "@/lib/validators";

type Cliente = any;

const empty = {
  tipo_pessoa: "PF", nome: "", cpf_cnpj: "", inscricao_estadual: "", nome_fantasia: "", responsavel: "",
  email: "", telefone: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", observacoes: "",
};

const Clientes = () => {
  const { user } = useAuth();
  const [list, setList] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<any>(empty);
  const [editId, setEditId] = useState<string | null>(null);

  useEffect(() => { document.title = "Clientes | MEI HUB"; load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("clientes").select("*").order("created_at", { ascending: false });
    setList(data || []);
    setLoading(false);
  };

  const openNew = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (c: Cliente) => { setForm(c); setEditId(c.id); setOpen(true); };

  const handleCep = async (v: string) => {
    const m = maskCEP(v);
    setForm((f: any) => ({ ...f, cep: m }));
    if (onlyDigits(m).length === 8) {
      const r = await buscarCEP(m);
      // Copia só os campos de endereço (a busca também devolve o código IBGE, que não é coluna de clientes).
      if (r) setForm((f: any) => ({ ...f, logradouro: r.logradouro, bairro: r.bairro, cidade: r.cidade, estado: r.estado }));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const doc = onlyDigits(form.cpf_cnpj);
    if (form.tipo_pessoa === "PF" && !validarCPF(doc)) return toast.error("CPF inválido");
    if (form.tipo_pessoa === "PJ" && !validarCNPJ(doc)) return toast.error("CNPJ inválido");
    setSaving(true);
    const payload = { ...form, user_id: user.id };
    delete payload.id; delete payload.created_at; delete payload.updated_at;
    const { error } = editId
      ? await supabase.from("clientes").update(payload).eq("id", editId)
      : await supabase.from("clientes").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(editId ? "Cliente atualizado" : "Cliente cadastrado");
    setOpen(false); load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("clientes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Cliente excluído"); load();
  };

  const filtered = list.filter(c => {
    const s = search.toLowerCase();
    const d = onlyDigits(search);
    return c.nome?.toLowerCase().includes(s) || (d && onlyDigits(c.cpf_cnpj || "").includes(d)) || c.cidade?.toLowerCase().includes(s);
  });

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Clientes</h1>
          <p className="text-muted-foreground">Gerencie seus clientes PF e PJ</p>
        </div>
        <Button variant="hero" onClick={openNew}><Plus className="w-4 h-4 mr-2" />Novo cliente</Button>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, CPF/CNPJ ou cidade..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{filtered.length} cliente(s)</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> :
            filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <UsersIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Nenhum cliente cadastrado</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map(c => (
                  <div key={c.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/60 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold truncate">{c.nome}</p>
                        <Badge variant={c.tipo_pessoa === "PJ" ? "default" : "secondary"}>{c.tipo_pessoa}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{c.cpf_cnpj} {c.cidade && `• ${c.cidade}/${c.estado}`}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(c)}><Edit className="w-4 h-4" /></Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
                            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(c.id)}>Excluir</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Editar" : "Novo"} cliente</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label>Tipo de pessoa</Label>
              <RadioGroup value={form.tipo_pessoa} onValueChange={v => setForm({ ...form, tipo_pessoa: v })} className="flex gap-4 mt-2">
                <div className="flex items-center gap-2"><RadioGroupItem value="PF" id="pf" /><Label htmlFor="pf">Pessoa Física</Label></div>
                <div className="flex items-center gap-2"><RadioGroupItem value="PJ" id="pj" /><Label htmlFor="pj">Pessoa Jurídica</Label></div>
              </RadioGroup>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cli-nome">{form.tipo_pessoa === "PJ" ? "Razão Social" : "Nome completo"} *</Label>
                <Input id="cli-nome" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} required />
              </div>
              <div>
                <Label htmlFor="cli-cpf_cnpj">{form.tipo_pessoa === "PJ" ? "CNPJ" : "CPF"} *</Label>
                <Input id="cli-cpf_cnpj" value={form.cpf_cnpj} onChange={e => setForm({ ...form, cpf_cnpj: maskCpfCnpj(e.target.value) })} required />
              </div>
            </div>

            {form.tipo_pessoa === "PJ" && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label htmlFor="cli-nome_fantasia">Nome fantasia</Label><Input id="cli-nome_fantasia" value={form.nome_fantasia || ""} onChange={e => setForm({ ...form, nome_fantasia: e.target.value })} /></div>
                <div><Label htmlFor="cli-responsavel">Responsável</Label><Input id="cli-responsavel" value={form.responsavel || ""} onChange={e => setForm({ ...form, responsavel: e.target.value })} /></div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label htmlFor="cli-inscricao_estadual">Inscrição Estadual</Label><Input id="cli-inscricao_estadual" value={form.inscricao_estadual || ""} onChange={e => setForm({ ...form, inscricao_estadual: e.target.value })} /></div>
              <div><Label htmlFor="cli-telefone">Telefone</Label><Input id="cli-telefone" value={form.telefone || ""} onChange={e => setForm({ ...form, telefone: maskTelefone(e.target.value) })} /></div>
            </div>

            <div><Label htmlFor="cli-email">E-mail</Label><Input id="cli-email" type="email" value={form.email || ""} onChange={e => setForm({ ...form, email: e.target.value })} /></div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label htmlFor="cli-cep">CEP</Label><Input id="cli-cep" value={form.cep || ""} onChange={e => handleCep(e.target.value)} placeholder="00000-000" /></div>
              <div className="sm:col-span-2"><Label htmlFor="cli-logradouro">Logradouro</Label><Input id="cli-logradouro" value={form.logradouro || ""} onChange={e => setForm({ ...form, logradouro: e.target.value })} /></div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div><Label htmlFor="cli-numero">Número</Label><Input id="cli-numero" value={form.numero || ""} onChange={e => setForm({ ...form, numero: e.target.value })} /></div>
              <div><Label htmlFor="cli-complemento">Complemento</Label><Input id="cli-complemento" value={form.complemento || ""} onChange={e => setForm({ ...form, complemento: e.target.value })} /></div>
              <div><Label htmlFor="cli-bairro">Bairro</Label><Input id="cli-bairro" value={form.bairro || ""} onChange={e => setForm({ ...form, bairro: e.target.value })} /></div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label htmlFor="cli-cidade">Cidade</Label><Input id="cli-cidade" value={form.cidade || ""} onChange={e => setForm({ ...form, cidade: e.target.value })} /></div>
              <div>
                <Label>UF</Label>
                <Select value={form.estado || ""} onValueChange={v => setForm({ ...form, estado: v })}>
                  <SelectTrigger><SelectValue placeholder="UF" /></SelectTrigger>
                  <SelectContent>{ESTADOS_BR.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div><Label htmlFor="cli-observacoes">Observações</Label><Textarea id="cli-observacoes" value={form.observacoes || ""} onChange={e => setForm({ ...form, observacoes: e.target.value })} /></div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="hero" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Clientes;
