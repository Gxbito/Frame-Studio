import Link from "next/link";

export default function ReviewerNotFound() {
  return <main className="flex h-dvh flex-col items-center justify-center gap-3 bg-background-base text-center"><h1 className="type-heading-3 text-text-primary">Asset no disponible</h1><p className="type-caption text-text-tertiary">El Asset no existe o no tenés permisos para verlo.</p><Link href="/projects" className="type-label-small text-accent-text underline">Volver a Projects</Link></main>;
}
