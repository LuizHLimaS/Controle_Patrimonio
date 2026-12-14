
import LoginForm from "@/components/login/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">

      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">

        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Controle Patrimonial
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Entre com suas credenciais para continuar.
          </p>
        </div>

        <LoginForm />

        <p className="mt-8 text-center text-xs text-gray-400">
          Sistema de Controle Patrimonial
        </p>

      </section>

    </main>
  );
}
