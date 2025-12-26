'use client';

import { useUser } from '@/firebase';
import { redirect } from 'next/navigation';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, ShieldAlert } from 'lucide-react';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading, tokenResult } = useUser();

  const isAdmin = tokenResult?.claims.admin === true;

  useEffect(() => {
    // If loading is finished and user is not an admin, redirect them.
    if (!isUserLoading && !isAdmin) {
      redirect('/app/operations');
    }
  }, [isUserLoading, isAdmin]);

  // While checking, show a loading state.
  if (isUserLoading || !tokenResult) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Verificando permissões...</p>
      </div>
    );
  }

  // If user is an admin, render the children.
  if (isAdmin) {
    return <>{children}</>;
  }

  // Fallback for the brief moment before redirect happens.
  return (
     <div className="flex h-screen w-full flex-col items-center justify-center bg-background">
        <ShieldAlert className="h-10 w-10 text-destructive" />
        <h2 className="mt-4 text-xl font-semibold">Acesso Negado</h2>
        <p className="mt-2 text-muted-foreground">
          Você não tem permissão para acessar esta página.
        </p>
    </div>
  );
}
