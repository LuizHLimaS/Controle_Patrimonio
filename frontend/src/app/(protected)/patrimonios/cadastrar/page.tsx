
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, Plus } from "lucide-react";

export default function CadastrarPatrimonioPage() {
  return (
    <main className="space-y-6">
      <div>
        <Link
          href="/patrimonios"
          className="inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          Voltar para patrimônios
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          Cadastrar patrimônios
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Escolha como deseja realizar o cadastro.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Link
          href="/patrimonios/cadastrar/individual"
          className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Plus size={25} />
          </div>

          <h2 className="text-lg font-semibold text-gray-900">
            Cadastro individual
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Cadastre um patrimônio por vez, preenchendo manualmente
            suas informações.
          </p>

          <span className="mt-5 inline-block text-sm font-medium text-blue-600 group-hover:text-blue-700">
            Cadastrar individualmente →
          </span>
        </Link>

        <Link
          href="/patrimonios/cadastrar/lote"
          className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-green-50 text-green-600">
            <FileSpreadsheet size={25} />
          </div>

          <h2 className="text-lg font-semibold text-gray-900">
            Cadastro em lote
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Importe vários patrimônios utilizando uma planilha Excel,
            revise os dados e confirme a importação.
          </p>

          <span className="mt-5 inline-block text-sm font-medium text-green-600 group-hover:text-green-700">
            Importar planilha →
          </span>
        </Link>
      </div>
    </main>
  );
}
