'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useUser, useCollection } from '@/firebase';
import { doc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useMemoFirebase } from '@/firebase/provider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DateRange } from 'react-day-picker';
import { subDays, format } from 'date-fns';
import { BarChart3, Users, Wallet, ShoppingCart, Loader2, ArrowRight, TrendingDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Step = {
    id: string;
    order: number;
    name: string;
    stepSlug: string;
    matchType: 'URL' | 'REGEX' | 'EVENT' | 'STEP_SLUG';
    matchValue: string;
};

type StatsDay = {
    id: string; // YYYY-MM-DD
    pageViews?: number;
    sessions?: number;
    stepCounts?: Record<string, number>;
    eventsCounts?: Record<string, number>;
    purchases?: number;
    revenueCents?: number;
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 100);
};

const FunnelStepComponent = ({ steps, stats }: { steps: Step[], stats: any[] }) => {
    if (steps.length === 0) {
        return (
            <div className="text-center py-10 text-muted-foreground">
                Nenhuma etapa configurada para este funil.
            </div>
        );
    }

    const totalStepCounts = stats.reduce((acc, day) => {
        if (!day.stepCounts) return acc;
        for (const stepId in day.stepCounts) {
            acc[stepId] = (acc[stepId] || 0) + day.stepCounts[stepId];
        }
        return acc;
    }, {} as Record<string, number>);

    const sortedSteps = [...steps].sort((a, b) => a.order - b.order);

    return (
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-0 p-4 overflow-x-auto">
            {sortedSteps.map((step, index) => {
                const count = totalStepCounts[step.id] || 0;
                const nextStep = sortedSteps[index + 1];
                const nextCount = nextStep ? (totalStepCounts[nextStep.id] || 0) : 0;
                const conversionRate = count > 0 ? (nextCount / count) * 100 : 0;
                const dropOff = count > 0 ? 100 - conversionRate : 0;

                return (
                    <div key={step.id} className="flex flex-col md:flex-row items-center w-full md:w-auto">
                        <div className="flex flex-col items-center p-4 rounded-lg border bg-background/50 min-w-[200px] text-center">
                            <span className="text-sm font-semibold text-muted-foreground">{step.name}</span>
                            <span className="text-3xl font-bold my-2">{count.toLocaleString('pt-BR')}</span>
                            <span className="text-xs text-muted-foreground">visitas na etapa</span>
                        </div>
                        {nextStep && (
                            <div className="flex md:flex-col items-center justify-center mx-4 my-2 md:my-0">
                                <ArrowRight className="h-6 w-6 text-muted-foreground hidden md:block" />
                                <TrendingDown className="h-6 w-6 text-muted-foreground md:hidden" />
                                <div className="text-center ml-2 md:ml-0 md:mt-2">
                                    <p className="text-sm font-semibold text-green-400">{conversionRate.toFixed(1)}%</p>
                                    <p className="text-xs text-red-400/80">-{dropOff.toFixed(1)}%</p>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};


export default function OperationDashboardPage() {
    const params = useParams();
    const { operationId } = params;
    const { user } = useUser();
    const firestore = useFirestore();
    const [stats, setStats] = useState<StatsDay[]>([]);
    const [isStatsLoading, setIsStatsLoading] = useState(true);

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: subDays(new Date(), 7),
        to: new Date(),
    });

    const operationRef = useMemoFirebase(() => {
        if (!firestore || !user || !operationId) return null;
        return doc(firestore, `users/${user.uid}/operations/${operationId as string}`);
    }, [firestore, user, operationId]);

    const { data: operation, isLoading: isOperationLoading } = useDoc<any>(operationRef);

    const fetchStats = useCallback(async () => {
        if (!operationRef || !dateRange?.from || !dateRange?.to) return;
        setIsStatsLoading(true);

        const startDate = format(dateRange.from, 'yyyy-MM-dd');
        const endDate = format(dateRange.to, 'yyyy-MM-dd');

        const statsQuery = query(
            collection(operationRef, 'statsDays'),
            where('id', '>=', startDate),
            where('id', '<=', endDate),
            orderBy('id', 'asc')
        );

        try {
            const querySnapshot = await getDocs(statsQuery);
            const fetchedStats = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StatsDay));
            setStats(fetchedStats);
        } catch (error) {
            console.error("Error fetching stats:", error);
        } finally {
            setIsStatsLoading(false);
        }
    }, [operationRef, dateRange]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);


    const aggregatedStats = useMemo(() => {
        return stats.reduce(
            (acc, day) => {
                acc.revenueCents += day.revenueCents || 0;
                acc.purchases += day.purchases || 0;
                acc.sessions += day.sessions || 0;
                return acc;
            },
            { revenueCents: 0, purchases: 0, sessions: 0 }
        );
    }, [stats]);


    if (isOperationLoading) {
        return (
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
                <Skeleton className="h-8 w-1/4 mb-4" />
                <Skeleton className="h-6 w-1/2 mb-8" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                </div>
                <Skeleton className="h-96" />
            </main>
        );
    }
    
    return (
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row items-start justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{operation?.name}</h1>
                    <p className="text-muted-foreground mt-1">Visão geral das métricas do seu funil.</p>
                </div>
                <div className="flex items-center gap-2">
                    <DateRangePicker dateRange={dateRange} onUpdate={setDateRange} />
                </div>
            </div>

            {isStatsLoading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                    <Skeleton className="h-32" />
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="bg-card/50 border-border">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Faturamento Total</CardTitle>
                            <Wallet className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(aggregatedStats.revenueCents)}</div>
                            <p className="text-xs text-muted-foreground">no período selecionado</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-card/50 border-border">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Vendas</CardTitle>
                            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{aggregatedStats.purchases.toLocaleString('pt-BR')}</div>
                            <p className="text-xs text-muted-foreground">no período selecionado</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-card/50 border-border">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Visitantes</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{aggregatedStats.sessions.toLocaleString('pt-BR')}</div>
                            <p className="text-xs text-muted-foreground">Sessões únicas no período</p>
                        </CardContent>
                    </Card>
                     <Card className="bg-card/50 border-border">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Lucro</CardTitle>
                            <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                             <div className="text-2xl font-bold text-muted-foreground/50">--</div>
                             <p className="text-xs text-muted-foreground">Configure os gastos para calcular</p>
                        </CardContent>
                    </Card>
                </div>
            )}
            
            <div className="mt-8">
              <Tabs defaultValue="funnel">
                  <TabsList>
                      <TabsTrigger value="funnel">Funil de Conversão</TabsTrigger>
                      <TabsTrigger value="charts" disabled>Gráficos</TabsTrigger>
                      <TabsTrigger value="utm" disabled>Campanhas (UTM)</TabsTrigger>
                      <TabsTrigger value="behavior" disabled>Comportamento</TabsTrigger>
                      <TabsTrigger value="events" disabled>Eventos</TabsTrigger>
                  </TabsList>
                  <TabsContent value="funnel" className="mt-4">
                      <Card className="bg-card/50 border-border">
                        <CardHeader>
                            <CardTitle>Etapas do Funil</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isStatsLoading ? (
                                <div className="flex items-center justify-center p-10">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : (
                                <FunnelStepComponent steps={operation?.steps || []} stats={stats} />
                            )}
                        </CardContent>
                      </Card>
                  </TabsContent>
              </Tabs>
            </div>
        </main>
    );
}
