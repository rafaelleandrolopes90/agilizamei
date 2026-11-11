import { Badge } from "@/components/ui/badge";
import { maskCEP, maskCNPJ, maskTelefone } from "@/lib/validators";

/** Dados públicos do CNPJ (BrasilAPI, base da Receita Federal). */
export interface DadosCnpj {
  cnpj: string;
  razao_social?: string;
  nome_fantasia?: string;
  descricao_identificador_matriz_filial?: string;
  data_inicio_atividade?: string;
  porte?: string;
  cnae_fiscal?: number | string;
  cnae_fiscal_descricao?: string;
  cnaes_secundarios?: { codigo: number | string; descricao: string }[];
  natureza_juridica?: string;
  codigo_natureza_juridica?: number | string;
  descricao_tipo_de_logradouro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  cep?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  email?: string | null;
  ddd_telefone_1?: string;
  ddd_telefone_2?: string;
  ente_federativo_responsavel?: string;
  descricao_situacao_cadastral?: string;
  data_situacao_cadastral?: string;
  descricao_motivo_situacao_cadastral?: string;
  situacao_especial?: string;
  data_situacao_especial?: string | null;
  opcao_pelo_mei?: boolean | null;
  data_opcao_pelo_mei?: string | null;
  opcao_pelo_simples?: boolean | null;
  codigo_municipio_ibge?: number | string;
}

const data = (iso?: string | null) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("pt-BR") : "");
const nat = (cod?: number | string, desc?: string) => {
  const c = String(cod ?? "");
  return [c.length === 4 ? `${c.slice(0, 3)}-${c.slice(3)}` : c, desc].filter(Boolean).join(" - ");
};
/** CNAE 6201501 → 62.01-5-01 */
export const formatarCnae = (cod?: number | string) => {
  const c = String(cod ?? "").padStart(7, "0");
  return c.length === 7 ? `${c.slice(0, 2)}.${c.slice(2, 4)}-${c.slice(4, 5)}-${c.slice(5)}` : c;
};
const porteTexto = (p?: string) => (p === "MICRO EMPRESA" ? "ME" : p === "EMPRESA DE PEQUENO PORTE" ? "EPP" : p || "");

function Campo({ rotulo, valor, className = "" }: { rotulo: string; valor?: string | null; className?: string }) {
  return (
    <div className={`border rounded-md px-3 py-2 min-w-0 ${className}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{rotulo}</p>
      <p className="text-sm font-medium break-words">{valor || "********"}</p>
    </div>
  );
}

export default function CartaoCnpj({ d }: { d: DadosCnpj }) {
  const ativa = (d.descricao_situacao_cadastral || "").toUpperCase() === "ATIVA";
  const telefones = [d.ddd_telefone_1, d.ddd_telefone_2].filter(Boolean).map((t) => maskTelefone(String(t))).join(" / ");
  const secundarias = (d.cnaes_secundarios || []).filter((c) => Number(c.codigo) > 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={ativa ? "default" : "destructive"}>Situação: {d.descricao_situacao_cadastral || "—"}</Badge>
        {d.opcao_pelo_mei && <Badge variant="secondary">Optante MEI{d.data_opcao_pelo_mei ? ` desde ${data(d.data_opcao_pelo_mei)}` : ""}</Badge>}
        {d.opcao_pelo_mei === false && <Badge variant="destructive">Não optante pelo MEI</Badge>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
        <Campo className="sm:col-span-3" rotulo="Número de inscrição" valor={`${maskCNPJ(d.cnpj)} ${d.descricao_identificador_matriz_filial || ""}`.trim()} />
        <Campo className="sm:col-span-3" rotulo="Data de abertura" valor={data(d.data_inicio_atividade)} />
        <Campo className="sm:col-span-6" rotulo="Nome empresarial" valor={d.razao_social} />
        <Campo className="sm:col-span-4" rotulo="Título do estabelecimento (nome de fantasia)" valor={d.nome_fantasia} />
        <Campo className="sm:col-span-2" rotulo="Porte" valor={porteTexto(d.porte)} />
        <Campo className="sm:col-span-6" rotulo="Código e descrição da atividade econômica principal" valor={d.cnae_fiscal ? `${formatarCnae(d.cnae_fiscal)} - ${d.cnae_fiscal_descricao || ""}` : ""} />
        <div className="sm:col-span-6 border rounded-md px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Código e descrição das atividades econômicas secundárias</p>
          {secundarias.length === 0 ? <p className="text-sm font-medium">Não informada</p> : (
            <ul className="text-sm font-medium space-y-0.5">
              {secundarias.map((c) => <li key={String(c.codigo)}>{formatarCnae(c.codigo)} - {c.descricao}</li>)}
            </ul>
          )}
        </div>
        <Campo className="sm:col-span-6" rotulo="Código e descrição da natureza jurídica" valor={nat(d.codigo_natureza_juridica, d.natureza_juridica)} />
        <Campo className="sm:col-span-4" rotulo="Logradouro" valor={[d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(" ")} />
        <Campo className="sm:col-span-1" rotulo="Número" valor={d.numero} />
        <Campo className="sm:col-span-1" rotulo="Complemento" valor={d.complemento} />
        <Campo className="sm:col-span-2" rotulo="CEP" valor={d.cep ? maskCEP(String(d.cep)) : ""} />
        <Campo className="sm:col-span-2" rotulo="Bairro/Distrito" valor={d.bairro} />
        <Campo className="sm:col-span-1" rotulo="Município" valor={d.municipio} />
        <Campo className="sm:col-span-1" rotulo="UF" valor={d.uf} />
        <Campo className="sm:col-span-3" rotulo="Endereço eletrônico" valor={d.email ? String(d.email).toUpperCase() : ""} />
        <Campo className="sm:col-span-3" rotulo="Telefone" valor={telefones} />
        <Campo className="sm:col-span-6" rotulo="Ente federativo responsável (EFR)" valor={d.ente_federativo_responsavel} />
        <Campo className="sm:col-span-3" rotulo="Situação cadastral" valor={d.descricao_situacao_cadastral} />
        <Campo className="sm:col-span-3" rotulo="Data da situação cadastral" valor={data(d.data_situacao_cadastral)} />
        <Campo className="sm:col-span-6" rotulo="Motivo de situação cadastral" valor={d.descricao_motivo_situacao_cadastral} />
        <Campo className="sm:col-span-3" rotulo="Situação especial" valor={d.situacao_especial} />
        <Campo className="sm:col-span-3" rotulo="Data da situação especial" valor={data(d.data_situacao_especial)} />
      </div>
    </div>
  );
}
