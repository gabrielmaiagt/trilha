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
import { Settings, BarChart3, LogOut, Package, UserCircle, Rocket, Wallet, List } from 'lucide-react';
import { useAuth, useUser } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '../ui/button';
import { signOut } from 'firebase/auth';
import { useRouter, usePathname, useParams } from 'next/navigation';
import { Skeleton } from '../ui/skeleton';
import Link from 'next/link';


export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const operationId = params.operationId as string;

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
    return pathname === path;
  }

  const getPath = (path: string) => {
    if(path.includes('[operationId]')) {
        return operationId ? path.replace('[operationId]', operationId) : '/app/operations';
    }
    return path;
  }

  const isSettingsPage = isActive('/app/operations/[operationId]/settings');
  const isDashboardPage = isActive('/app/operations/[operationId]');
  const isFinancePage = pathname?.includes('/finance');
  const isEventsPage = pathname?.includes('/events');
  

  return (
    <SidebarProvider>
      <Sidebar side="left" variant="sidebar" collapsible="icon">
        <SidebarHeader>
        <Link href="/app/operations" className="flex items-center gap-2 p-2">
            <svg
              className="size-6 shrink-0"
              viewBox="0 0 81 91"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M40.5 0L81 22.75V68.25L40.5 91L0 68.25V22.75L40.5 0Z"
                fill="url(#paint0_linear_14_30)"
              ></path>
              <path
                d="M60.75 33.8249L40.5 45.2166L20.25 33.8249"
                stroke="white"
                strokeOpacity="0.75"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              ></path>
              <path
                d="M40.5 91V45.5"
                stroke="white"
                strokeOpacity="0.75"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              ></path>
              <path
                d="M81 22.75L40.5 45.5"
                stroke="white"
                strokeOpacity="0.75"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              ></path>
              <defs>
                <linearGradient
                  id="paint0_linear_14_30"
                  x1="40.5"
                  y1="0"
                  x2="40.5"
                  y2="91"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#38BDF8"></stop>
                  <stop offset="1" stopColor="#38BDF8" stopOpacity="0.5"></stop>
                </linearGradient>
              </defs>
            </svg>
            <span className="text-lg font-semibold">FunnelControl</span>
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
                            isActive={isDashboardPage && !isSettingsPage && !isFinancePage && !isEventsPage}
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
                     <SidebarMenuItem>
                        <SidebarMenuButton 
                            tooltip="Financeiro" 
                            isActive={isFinancePage}
                            onClick={() => router.push(getPath('/app/operations/[operationId]'))}
                        >
                            <Wallet />
                            <span>Financeiro</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuButton 
                            tooltip="Eventos" 
                            isActive={isEventsPage}
                            onClick={() => router.push(getPath('/app/operations/[operationId]'))}
                        >
                            <List />
                            <span>Eventos</span>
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
              <DropdownMenuItem>
                <UserCircle className="mr-2 h-4 w-4" />
                <span>Perfil</span>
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
