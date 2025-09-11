'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const navLinks = [
  { href: '/', label: 'Moldes' },
  { href: '/bonus', label: 'Bônus' },
  { href: '/meu-pacote', label: 'Meu Pacote' },
  { href: '/faq', label: 'FAQ' },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Sprout className="h-6 w-6 text-primary" />
          <span className="hidden font-bold sm:inline-block">Tricotin Hub</span>
        </Link>

        <nav className="hidden items-center gap-4 text-sm md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'transition-colors hover:text-foreground/80',
                pathname === link.href ? 'text-foreground' : 'text-foreground/60'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild>
            <a href="/bonus/guia-rapido.pdf" target="_blank" rel="noopener noreferrer">
              <Download />
              <span className="hidden sm:inline">Guia Rápido</span>
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}
