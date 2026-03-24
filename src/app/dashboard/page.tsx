import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { SubscriptionPlans } from "./subscription-plans";

export default async function DashboardPage() {
  const session = await auth();
  const isSubscribe = false;

  if (!session?.user) {
    redirect("/auth/signin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h1 className="mb-6 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Dashboard
        </h1>

        <div className="flex gap-6">
          {/* Colonne gauche — infos utilisateur */}
          <div className="flex-1 space-y-4">
            <p className="text-zinc-600 dark:text-zinc-400">
              Bienvenue, {session.user.name} !
            </p>
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900 space-y-2">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-zinc-900 dark:text-zinc-50">Email :</span>{" "}
                {session.user.email}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Se déconnecter
              </button>
            </form>
          </div>

          {/* Séparateur vertical */}
          <div className="w-px bg-zinc-200 dark:bg-zinc-800" />

          {/* Colonne droite — abonnement */}
          <div className="flex-1 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Abonnement
            </h2>
            <SubscriptionPlans isSubscribed={isSubscribe} />
          </div>
        </div>
      </div>
    </div>
  );
}
