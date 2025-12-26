'use client';

import { useCollection, useFirestore } from '@/firebase';
import { collectionGroup, query, orderBy, DocumentData } from 'firebase/firestore';
import { useMemoFirebase } from '@/firebase/provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BarChart3 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Operation extends DocumentData {
    id: string;
    name: string;
    ownerId: string;
    createdAt: {
        toDate: () => Date;
    };
}

export default function AdminPage() {
    const firestore = useFirestore();

    const allOperationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collectionGroup(firestore, 'operations'), orderBy('createdAt', 'desc'));
    }, [firestore]);

    const { data: operations, isLoading } = useCollection<Operation>(allOperationsQuery);

    if (isLoading) {
        return (
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
                <div className="mb-8">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-80 mt-2" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                        </div>
                    </CardContent>
                </Card>
            </main>
        );
    }
    
    return (
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Painel do Administrador</h1>
                <p className="text-muted-foreground mt-1">Visão geral de todas as operações no sistema.</p>
            </div>

            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Todas as Operações</CardTitle>
                    <CardDescription>
                        {operations ? `${operations.length} operações encontradas.` : 'Nenhuma operação encontrada.'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nome da Operação</TableHead>
                                <TableHead>ID do Dono</TableHead>
                                <TableHead>Criada em</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {operations && operations.length > 0 ? (
                                operations.map((op) => (
                                    <TableRow key={op.id}>
                                        <TableCell className="font-medium">{op.name}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="font-mono">{op.ownerId}</Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {op.createdAt ? formatDistanceToNow(op.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'N/A'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm" asChild>
                                                <Link href={`/app/operations/${op.id}`}>
                                                    <BarChart3 className="mr-2 h-4 w-4" />
                                                    Ver Dashboard
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        Nenhuma operação encontrada.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </main>
    );
}
