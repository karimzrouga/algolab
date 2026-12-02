import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-20 text-center">
      <span className="chip chip-accent">Erreur 404</span>
      <h1 className="mt-4 font-title text-3xl font-bold">
        Page introuvable
      </h1>
      <p className="mt-3 text-muted">
        Cette page n&apos;existe pas ou la leçon demandée n&apos;est pas encore
        publiée.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">
          Retour à l&apos;accueil
        </Link>
        <Link href="/lecons" className="btn btn-outline">
          Voir les leçons
        </Link>
      </div>
    </div>
  );
}
