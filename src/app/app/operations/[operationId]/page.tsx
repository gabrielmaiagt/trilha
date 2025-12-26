'use client';

import { useParams } from 'next/navigation';
import { useDoc, useFirestore, useUser } from '@/firebase';
import { doc, collection, query, where, getDocs, orderBy, limit, addDoc, serverTimestamp, Timestamp, DocumentData } from 'firebase/firestore';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useMemoFirebase } from '@/firebase/provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DateRange } from 'react-day-picker';
import { subDays, format } from 'date-fns';
import { BarChart3, Users, Wallet, ShoppingCart, Loader2, ArrowRight, TrendingDown, DollarSign, LineChart, Megaphone } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ResponsiveContainer, BarChart, XAxis, YAxis, Tooltip, Bar, LineChart as RechartsLineChart, Line, CartesianGrid, TooltipProps } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';

type Step = {
    id: string;
    order: number;
    name: string;
    stepSlug: string;
    matchType: 'URL' | 'REGEX' | 'EVENT' | 'STEP_SLUG';
    matchValue: string;
};

type Operation = {
    id: string;
    name: string;
    steps: Step[];
    ownerId: string;
}

type StatsDay = {
    id: string; // YYYY-MM-DD
    pageViews?: number;
    sessions?: number;
    stepCounts?: Record<string, number>;
    eventsCounts?: Record<string, number>;
    purchases?: number;
    revenueCents?: number;
    scroll?: Record<string, Record<string, number>>;
    faqClicks?: Record<string, number>;
};

type AdSpend = {
    id: string;
    day: string;
    amountCents: number;
    note?: string;
}

type ManualRevenue = {
    id: string;
    day: string;
    amountCents: number;
    note?: string;
}

type EventData = {
    id: string;
    type: string;
    path: string;
    utm?: { utm_campaign?: string };
    ts: Timestamp;
}

type UtmReportData = {
    campaign: string;
    visitors: number;
    sales: number;
    conversionRate: number;
    revenue: number;
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 100);
};

const ChartTooltipContent = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-2 shadow-sm">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col space-y-1">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                Data
              </span>
              <span className="font-bold text-muted-foreground">{label}</span>
            </div>
            <div className="flex flex-col space-y-1">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                Faturamento
              </span>
              <span className="font-bold">
                {formatCurrency(payload[0].value || 0)}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

const FunnelStepComponent = ({ steps, stats }: { steps: Step[], stats: StatsDay[] }) => {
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
    const { user, tokenResult } = useUser();
    const firestore = useFirestore();
    const [stats, setStats] = useState<StatsDay[]>([]);
    const [adSpend, setAdSpend] = useState<AdSpend[]>([]);
    const [manualRevenue, setManualRevenue] = useState<ManualRevenue[]>([]);
    const [events, setEvents] = useState<EventData[]>([]);
    const [utmReport, setUtmReport] = useState<UtmReportData[]>([]);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const { toast } = useToast();
    const [newSpend, setNewSpend] = useState({ day: format(new Date(), 'yyyy-MM-dd'), amountCents: 0, note: '' });
    const [isSpendDialogOpen, setIsSpendDialogOpen] = useState(false);

    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: subDays(new Date(), 6),
        to: new Date(),
    });

    const { data: operation, isLoading: isOperationLoading } = useDoc<Operation>(
        useMemoFirebase(() => {
          if (!firestore || !operationId) return null;
          // Admin users might be viewing this page, so we need a flexible path.
          // We'll fetch the operation doc first to find the ownerId.
          // This hook is just to get the data, the real path is constructed below.
          // For now, this is a bit tricky. We'll assume the user is the owner,
          // but the security rules will handle the admin case for data fetching.
          if (!user) return null;
          return doc(firestore, `users/${user.uid}/operations/${operationId as string}`);
        }, [firestore, user, operationId])
      );

      const operationOwnerId = operation?.ownerId || user?.uid;
    
      const operationRef = useMemoFirebase(() => {
        if (!firestore || !operationOwnerId || !operationId) return null;
        return doc(firestore, `users/${operationOwnerId}/operations/${operationId as string}`);
      }, [firestore, operationOwnerId, operationId]);

    const fetchAllData = useCallback(async () => {
        if (!operationRef || !dateRange?.from || !dateRange?.to || !tokenResult || !operationOwnerId) return;
        setIsDataLoading(true);
    
        const startDate = format(dateRange.from, 'yyyy-MM-dd');
        const endDate = format(dateRange.to, 'yyyy-MM-dd');
    
        const collectionsToFetch = [
            { name: 'statsDays', setter: setStats, orderByField: 'id' },
            { name: 'adSpend', setter: setAdSpend, orderByField: 'day' },
            { name: 'manualRevenue', setter: setManualRevenue, orderByField: 'day' },
            { name: 'events', setter: setEvents, orderByField: 'ts', limit: 50 },
        ] as const;
    
        try {
            const token = await tokenResult.token;
            await Promise.all(collectionsToFetch.map(async (c) => {
                 const collectionRef = collection(operationRef, c.name);
                 let q;

                if (c.name === 'events') {
                     q = query(collectionRef, orderBy(c.orderByField, 'desc'), limit(c.limit as number));
                } else {
                     q = query(collectionRef, where(c.orderByField, '>=', startDate), where(c.orderByField, '<=', endDate), orderBy(c.orderByField, 'asc'));
                }

                const snapshot = await getDocs(q);
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as DocumentData }));
                c.setter(data as any);
            }));

            // Fetch UTM report
            if (token) {
                const from = dateRange.from.toISOString();
                const to = dateRange.to.toISOString();
                const url = `/api/report/utm?operationId=${operationId}&ownerId=${operationOwnerId}&from=${from}&to=${to}`
                const response = await fetch(url, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const reportData: UtmReportData[] = await response.json();
                    setUtmReport(reportData);
                } else {
                    console.error("Failed to fetch UTM report");
                    setUtmReport([]);
                }
            }

        } catch (error) {
            console.error("Error fetching data:", error);
            toast({ variant: "destructive", title: "Erro ao buscar dados", description: "Não foi possível carregar os dados para este período." });
        } finally {
            setIsDataLoading(false);
        }
    }, [operationRef, dateRange, toast, operationId, tokenResult, operationOwnerId]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);


    const { totalRevenue, totalPurchases, totalSessions, totalAdSpend, totalProfit } = useMemo(() => {
        const aggregatedStats = stats.reduce(
            (acc, day) => {
                acc.revenueCents += day.revenueCents || 0;
                acc.purchases += day.purchases || 0;
                acc.sessions += day.sessions || 0;
                return acc;
            },
            { revenueCents: 0, purchases: 0, sessions: 0 }
        );

        const totalManualRevenue = manualRevenue.reduce((acc, item) => acc + item.amountCents, 0);
        const totalAdSpendValue = adSpend.reduce((acc, item) => acc + item.amountCents, 0);

        const totalRevenueValue = aggregatedStats.revenueCents + totalManualRevenue;
        const totalProfitValue = totalRevenueValue - totalAdSpendValue;

        return { 
            totalRevenue: totalRevenueValue, 
            totalPurchases: aggregatedStats.purchases, 
            totalSessions: aggregatedStats.sessions,
            totalAdSpend: totalAdSpendValue,
            totalProfit: totalProfitValue
        };
    }, [stats, adSpend, manualRevenue]);

    const chartData = useMemo(() => {
        if (!dateRange?.from || !dateRange?.to) return [];
        const dataMap = new Map<string, number>();
        for (let d = new Date(dateRange.from); d <= dateRange.to; d.setDate(d.getDate() + 1)) {
            dataMap.set(format(d, 'dd/MM'), 0);
        }
        stats.forEach(day => {
            const dayFormatted = format(new Date(day.id), 'dd/MM');
            if (dataMap.has(dayFormatted)) {
                dataMap.set(dayFormatted, (dataMap.get(dayFormatted) || 0) + (day.revenueCents || 0));
            }
        });
        return Array.from(dataMap.entries()).map(([name, value]) => ({ name, Faturamento: value }));
    }, [stats, dateRange]);


    const { scrollData, faqData } = useMemo(() => {
        const scrollMap: Record<string, Record<string, number>> = {};
        const faqMap: Record<string, number> = {};
        
        stats.forEach(day => {
          // Aggregate Scroll Data
          if (day.scroll) {
            Object.entries(day.scroll).forEach(([path, depths]) => {
              const cleanPath = path.replace(/_/g, '/') || '/';
              if (!scrollMap[cleanPath]) scrollMap[cleanPath] = {};
              Object.entries(depths).forEach(([depth, count]) => {
                scrollMap[cleanPath][depth] = (scrollMap[cleanPath][depth] || 0) + count;
              });
            });
          }
      
          // Aggregate FAQ Data
          if (day.faqClicks) {
            Object.entries(day.faqClicks).forEach(([label, count]) => {
              const cleanLabel = label.replace(/_/g, ' ');
              faqMap[cleanLabel] = (faqMap[cleanLabel] || 0) + count;
            });
          }
        });
      
        const sortedFaq = Object.entries(faqMap).sort(([, a], [, b]) => b - a);

        return { scrollData: scrollMap, faqData: sortedFaq };
      }, [stats]);


    const handleAddSpend = async () => {
        if (!operationRef || newSpend.amountCents <= 0) {
            toast({ variant: 'destructive', title: 'Valor inválido', description: 'O valor do gasto deve ser maior que zero.' });
            return;
        }
        try {
            await addDoc(collection(operationRef, 'adSpend'), {
                ...newSpend,
                day: format(new Date(newSpend.day), 'yyyy-MM-dd'), // ensure correct format
                createdAt: serverTimestamp()
            });
            toast({ title: 'Gasto adicionado!' });
            setNewSpend({ day: format(new Date(), 'yyyy-MM-dd'), amountCents: 0, note: '' });
            setIsSpendDialogOpen(false);
            fetchAllData(); // Refresh data
        } catch (error) {
            console.error("Error adding ad spend:", error);
            toast({ variant: 'destructive', title: 'Erro ao adicionar gasto' });
        }
    };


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
            <Dialog open={isSpendDialogOpen} onOpenChange={setIsSpendDialogOpen}>
                <div className="flex flex-col md:flex-row items-start justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{operation?.name}</h1>
                        <p className="text-muted-foreground mt-1">Visão geral das métricas do seu funil.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <DateRangePicker dateRange={dateRange} onUpdate={setDateRange} />
                    </div>
                </div>

                {isDataLoading ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Skeleton className="h-32" />
                        <Skeleton className="h-32" />
                        <Skeleton className="h-32" />
                        <Skeleton className="h-32" />
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Card className="bg-card/50 border-border">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Faturamento Total</CardTitle>
                                <Wallet className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
                                <p className="text-xs text-muted-foreground">no período selecionado</p>
                            </CardContent>
                        </Card>
                        <Card className="bg-card/50 border-border">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Vendas</CardTitle>
                                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{totalPurchases.toLocaleString('pt-BR')}</div>
                                <p className="text-xs text-muted-foreground">no período selecionado</p>
                            </CardContent>
                        </Card>
                        <Card className="bg-card/50 border-border">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Visitantes</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{totalSessions.toLocaleString('pt-BR')}</div>
                                <p className="text-xs text-muted-foreground">Sessões únicas no período</p>
                            </CardContent>
                        </Card>
                        <Card className="bg-card/50 border-border">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Lucro</CardTitle>
                                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {formatCurrency(totalProfit)}
                                </div>
                                <p className="text-xs text-muted-foreground">{formatCurrency(totalAdSpend)} em gastos</p>
                            </CardContent>
                        </Card>
                    </div>
                )}
                
                <div className="mt-8">
                <Tabs defaultValue="funnel">
                    <ScrollArea className="w-full whitespace-nowrap">
                        <TabsList className="grid w-full grid-cols-1 sm:w-auto sm:grid-cols-2 md:grid-cols-6">
                            <TabsTrigger value="funnel">Funil</TabsTrigger>
                            <TabsTrigger value="charts">Gráficos</TabsTrigger>
                            <TabsTrigger value="campaigns">Campanhas</TabsTrigger>
                            <TabsTrigger value="behavior">Comportamento</TabsTrigger>
                            <TabsTrigger value="finance">Financeiro</TabsTrigger>
                            <TabsTrigger value="events">Eventos</TabsTrigger>
                        </TabsList>
                    </ScrollArea>
                    <TabsContent value="funnel" className="mt-4">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Etapas do Funil</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {isDataLoading ? (
                                    <div className="flex items-center justify-center p-10">
                                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    </div>
                                ) : (
                                    <FunnelStepComponent steps={operation?.steps || []} stats={stats} />
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="charts" className="mt-4">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Evolução do Faturamento</CardTitle>
                                <CardDescription>Faturamento por dia no período selecionado.</CardDescription>
                            </CardHeader>
                            <CardContent className="h-[350px]">
                            {isDataLoading ? <Skeleton className="w-full h-full" /> : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <RechartsLineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => formatCurrency(value as number)} />
                                        <Tooltip content={<ChartTooltipContent />} cursor={{ fill: 'hsl(var(--accent))', fillOpacity: 0.1 }} />
                                        <Line type="monotone" dataKey="Faturamento" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4, fill: 'hsl(var(--primary))' }} />
                                    </RechartsLineChart>
                                </ResponsiveContainer>
                            )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="campaigns" className="mt-4">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Performance por Campanha</CardTitle>
                                <CardDescription>Desempenho agregado por `utm_campaign` no período.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isDataLoading ? <Skeleton className="h-64" /> : (
                                    <ScrollArea className="w-full whitespace-nowrap">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Campanha</TableHead>
                                                <TableHead className="text-right">Visitantes</TableHead>
                                                <TableHead className="text-right">Vendas</TableHead>
                                                <TableHead className="text-right">Conv. (%)</TableHead>
                                                <TableHead className="text-right">Faturamento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {utmReport.length > 0 ? utmReport.map(row => (
                                                <TableRow key={row.campaign}>
                                                    <TableCell className="font-medium flex items-center gap-2">
                                                    <Megaphone className="h-4 w-4 text-muted-foreground"/>
                                                    {row.campaign || '(not set)'}
                                                    </TableCell>
                                                    <TableCell className="text-right">{row.visitors.toLocaleString('pt-BR')}</TableCell>
                                                    <TableCell className="text-right">{row.sales.toLocaleString('pt-BR')}</TableCell>
                                                    <TableCell className="text-right">{row.conversionRate.toFixed(2)}%</TableCell>
                                                    <TableCell className="text-right">{formatCurrency(row.revenue)}</TableCell>
                                                </TableRow>
                                            )) : (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                                        Nenhum dado de campanha encontrado para este período.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                    </ScrollArea>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="behavior" className="mt-4 grid gap-4 md:grid-cols-2">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Profundidade de Scroll</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {isDataLoading ? <Skeleton className="h-64"/> : (
                                    <ScrollArea className="h-64">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Página</TableHead>
                                                <TableHead className="text-right">25%</TableHead>
                                                <TableHead className="text-right">50%</TableHead>
                                                <TableHead className="text-right">75%</TableHead>
                                                <TableHead className="text-right">90%</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {Object.keys(scrollData).length > 0 ? Object.entries(scrollData).map(([path, depths]) => (
                                            <TableRow key={path}>
                                                <TableCell className="font-medium">{path}</TableCell>
                                                <TableCell className="text-right">{(depths['25'] || 0).toLocaleString()}</TableCell>
                                                <TableCell className="text-right">{(depths['50'] || 0).toLocaleString()}</TableCell>
                                                <TableCell className="text-right">{(depths['75'] || 0).toLocaleString()}</TableCell>
                                                <TableCell className="text-right">{(depths['90'] || 0).toLocaleString()}</TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                                    Nenhum dado de scroll encontrado.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        </TableBody>
                                    </Table>
                                    </ScrollArea>
                                )}
                            </CardContent>
                        </Card>
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Cliques em FAQs</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {isDataLoading ? <Skeleton className="h-64"/> : (
                                    <ScrollArea className="h-64">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Pergunta</TableHead>
                                                <TableHead className="text-right">Cliques</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {faqData.length > 0 ? faqData.map(([label, count]) => (
                                            <TableRow key={label}>
                                                <TableCell className="font-medium">{label}</TableCell>
                                                <TableCell className="text-right">{count.toLocaleString()}</TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={2} className="h-24 text-center text-muted-foreground">
                                                    Nenhum clique em FAQ encontrado.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        </TableBody>
                                    </Table>
                                    </ScrollArea>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="finance" className="mt-4 grid gap-4 md:grid-cols-2">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Adicionar Gasto</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col items-start">
                                <Button onClick={() => setIsSpendDialogOpen(true)}>
                                    <DollarSign className="mr-2 h-4 w-4"/> Adicionar Gasto
                                </Button>
                            </CardContent>
                        </Card>
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Gastos no Período</CardTitle>
                                <CardDescription>{formatCurrency(totalAdSpend)}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isDataLoading ? <Skeleton className="h-64"/> : (
                                    <ScrollArea className="h-64">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Data</TableHead>
                                                <TableHead>Nota</TableHead>
                                                <TableHead className="text-right">Valor</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {adSpend.length > 0 ? adSpend.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell>{format(new Date(item.day), 'dd/MM/yyyy')}</TableCell>
                                                <TableCell>{item.note}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(item.amountCents)}</TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                                    Nenhum gasto adicionado no período.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        </TableBody>
                                    </Table>
                                    </ScrollArea>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="events" className="mt-4">
                        <Card className="bg-card/50 border-border">
                            <CardHeader>
                                <CardTitle>Eventos Recentes</CardTitle>
                            </CardHeader>
                            <CardContent className="h-[400px]">
                            {isDataLoading ? <Skeleton className="w-full h-full" /> : (
                                <ScrollArea className="h-full">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Evento</TableHead>
                                            <TableHead>Path</TableHead>
                                            <TableHead>Campanha</TableHead>
                                            <TableHead className="text-right">Horário</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {events.length > 0 ? events.map(event => (
                                            <TableRow key={event.id}>
                                                <TableCell><Badge variant="outline">{event.type}</Badge></TableCell>
                                                <TableCell className="font-mono text-xs">{event.path}</TableCell>
                                                <TableCell>{event.utm?.utm_campaign || '--'}</TableCell>
                                                <TableCell className="text-right text-xs text-muted-foreground">
                                                    {event.ts ? format(event.ts.toDate(), 'HH:mm:ss') : '--'}
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                                    Nenhum evento recente.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                                </ScrollArea>
                            )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
                </div>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Adicionar Gasto Manual</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="spend-day">Data</Label>
                            <Input id="spend-day" type="date" value={newSpend.day} onChange={e => setNewSpend({...newSpend, day: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="spend-amount">Valor (R$)</Label>
                            <Input id="spend-amount" type="number" placeholder="100.00" value={newSpend.amountCents / 100} onChange={e => setNewSpend({...newSpend, amountCents: Math.round(parseFloat(e.target.value) * 100)})} />
                        </div>
                            <div className="space-y-2">
                            <Label htmlFor="spend-note">Nota (Opcional)</Label>
                            <Input id="spend-note" placeholder="Ex: Ads Facebook" value={newSpend.note} onChange={e => setNewSpend({...newSpend, note: e.target.value})} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleAddSpend}>Salvar Gasto</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
