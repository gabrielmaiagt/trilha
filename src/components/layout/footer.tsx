export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t">
      <div className="container flex h-16 max-w-5xl items-center justify-between text-sm text-muted-foreground">
        <p>© {currentYear} Tricotin Hub — Todos os direitos reservados.</p>
        <p className="hidden sm:block">Uso pessoal. Não redistribua.</p>
      </div>
    </footer>
  );
}
