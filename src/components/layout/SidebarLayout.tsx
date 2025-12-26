'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Settings, BarChart3, LogOut, Package, UserCircle, Rocket, Shield, Wrench, Share2 } from 'lucide-react';
import { useAuth, useUser } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '../ui/button';
import { signOut } from 'firebase/auth';
import { useRouter, usePathname, useParams } from 'next/navigation';
import { Skeleton } from '../ui/skeleton';
import Link from 'next/link';


export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading, tokenResult } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const operationId = params.operationId as string;

  const isAdmin = tokenResult?.claims.admin === true;

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  const isActive = (path: string) => {
    if(path.includes('[operationId]') && operationId) {
        // Special case for dashboard to avoid matching settings page
        if(path.endsWith('[operationId]')) {
            return pathname === path.replace('[operationId]', operationId);
        }
        return pathname.startsWith(path.replace('[operationId]', operationId));
    }
    return pathname.startsWith(path);
  }

  const getPath = (path: string) => {
    if(path.includes('[operationId]')) {
        return operationId ? path.replace('[operationId]', operationId) : '/app/operations';
    }
    return path;
  }

  const isSettingsPage = isActive('/app/operations/[operationId]/settings');
  const isDashboardPage = isActive('/app/operations/[operationId]');
  
  return (
    <SidebarProvider>
      <Sidebar side="left" variant="sidebar" collapsible="icon">
        <SidebarHeader>
        <Link href="/app/operations" className="flex items-center gap-2 p-2">
            <svg 
                width="28" 
                height="28" 
                viewBox="0 0 24 24" 
                fill="none" 
                xmlns="http://www.w3.org/2000/svg"
            >
                <defs>
                    <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{stopColor: 'hsl(var(--primary))', stopOpacity: 1}} />
                        <stop offset="100%" style={{stopColor: 'hsl(280, 100%, 60%)', stopOpacity: 1}} />
                    </linearGradient>
                </defs>
                <path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" stroke="url(#logo-gradient)" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M2 7L12 12L22 7" stroke="url(#logo-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 12V22" stroke="url(#logo-gradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-lg font-semibold">Trilha</span>
          </Link>
        </SidebarHeader>

        <SidebarContent className="p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Operações"
                isActive={isActive('/app/operations') && !operationId}
                onClick={() => router.push('/app/operations')}
              >
                <Package />
                <span>Operações</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            {operationId && (
                <>
                    <SidebarMenuItem>
                        <SidebarMenuButton 
                            tooltip="Onboarding" 
                            isActive={isActive('/app/onboarding/[operationId]')}
                            onClick={() => router.push(getPath('/app/onboarding/[operationId]'))}
                        >
                            <Rocket />
                            <span>Onboarding</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton 
                            tooltip="Dashboard" 
                            isActive={isDashboardPage && !isSettingsPage}
                            onClick={() => router.push(getPath('/app/operations/[operationId]'))}
                        >
                            <BarChart3 />
                            <span>Dashboard</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuButton 
                            tooltip="Etapas & Config" 
                            isActive={isSettingsPage}
                            onClick={() => router.push(getPath('/app/operations/[operationId]/settings'))}
                        >
                            <Settings />
                            <span>Etapas & Config</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </>
            )}
             {isAdmin && (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Painel Admin"
                    isActive={isActive('/app/admin') && !isActive('/app/admin/tools')}
                    onClick={() => router.push('/app/admin')}
                  >
                    <Shield />
                    <span>Visão Geral</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Ferramentas Admin"
                    isActive={isActive('/app/admin/tools')}
                    onClick={() => router.push('/app/admin/tools')}
                  >
                    <Wrench />
                    <span>Ferramentas</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            )}
          </SidebarMenu>
        </SidebarContent>

        <div className="p-2 mt-auto">
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start p-2 h-auto">
                     <div className="flex items-center gap-3 w-full">
                        {isUserLoading ? (
                           <Skeleton className="size-8 rounded-full" />
                        ) : (
                           <Avatar className="size-8">
                           <AvatarImage src={user?.photoURL || ''} alt="Avatar do usuário" />
                           <AvatarFallback>{getInitials(user?.displayName || user?.email)}</AvatarFallback>
                           </Avatar>
                        )}
                        <div className="flex flex-col items-start overflow-hidden text-sm">
                           {isUserLoading ? (
                             <>
                               <Skeleton className="h-4 w-24 mb-1" />
                               <Skeleton className="h-3 w-32" />
                             </>
                           ) : (
                             <>
                              <span className="font-medium truncate">{user?.displayName || 'Usuário'}</span>
                              <span className="text-muted-foreground truncate">{user?.email}</span>
                             </>
                           )}
                        </div>
                     </div>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 mb-2" side="top" align="start">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/app/account">
                    <UserCircle className="mr-2 h-4 w-4" />
                    <span>Perfil</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Sidebar>
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}
