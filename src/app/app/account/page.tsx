'use client';

import { useState } from 'react';
import { useUser, useAuth } from '@/firebase';
import { updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function AccountPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { toast } = useToast();
  
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isReauthDialogOpen, setIsReauthDialogOpen] = useState(false);

  const handleUpdateName = async () => {
    if (!user || displayName === user.displayName) return;
    setIsSavingName(true);
    try {
      await updateProfile(user, { displayName });
      toast({ title: 'Sucesso!', description: 'Seu nome foi atualizado.' });
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Erro', description: 'Não foi possível atualizar seu nome.' });
    } finally {
      setIsSavingName(false);
    }
  };
  
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!user || !user.email) return;

    setIsSavingPassword(true);

    try {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);

        toast({ title: 'Sucesso!', description: 'Sua senha foi alterada.' });
        setIsReauthDialogOpen(false);
        setCurrentPassword('');
        setNewPassword('');

    } catch (error: any) {
        console.error(error);
        let description = 'Ocorreu um erro ao alterar sua senha.';
        if(error.code === 'auth/wrong-password') {
            description = 'A senha atual está incorreta. Tente novamente.';
        }
         if(error.code === 'auth/too-many-requests') {
            description = 'Muitas tentativas. Tente novamente mais tarde.';
        }
        toast({
            variant: 'destructive',
            title: 'Erro ao alterar senha',
            description: description
        });
    } finally {
        setIsSavingPassword(false);
    }
  }


  if (isUserLoading) {
    return (
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
            <Skeleton className="h-8 w-48"/>
            <Skeleton className="h-6 w-80"/>
            <Card className="bg-card/50 border-border">
                <CardHeader><Skeleton className="h-6 w-32"/></CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full"/>
                    <Skeleton className="h-10 w-24"/>
                </CardContent>
            </Card>
             <Card className="bg-card/50 border-border">
                <CardHeader><Skeleton className="h-6 w-32"/></CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full"/>
                    <Skeleton className="h-10 w-32"/>
                </CardContent>
            </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <Dialog open={isReauthDialogOpen} onOpenChange={setIsReauthDialogOpen}>
        <div className="max-w-3xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Minha Conta</h1>
                <p className="text-muted-foreground mt-1">Gerencie as informações do seu perfil.</p>
            </div>
          
            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Informações Pessoais</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="displayName">Nome</Label>
                        <Input 
                            id="displayName" 
                            value={displayName} 
                            onChange={(e) => setDisplayName(e.target.value)} 
                            placeholder="Seu nome"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">E-mail</Label>
                        <Input id="email" value={user?.email || ''} disabled />
                    </div>
                    <Button onClick={handleUpdateName} disabled={isSavingName}>
                        {isSavingName && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Salvar Nome
                    </Button>
                </CardContent>
            </Card>

            <Card className="bg-card/50 border-border">
                <CardHeader>
                    <CardTitle>Segurança</CardTitle>
                    <CardDescription>Altere sua senha de acesso.</CardDescription>
                </CardHeader>
                <CardContent>
                   <DialogTrigger asChild>
                     <Button variant="outline">Alterar Senha</Button>
                   </DialogTrigger>
                </CardContent>
            </Card>
        </div>

        <DialogContent className="sm:max-w-[425px] bg-card border-border">
            <DialogHeader>
            <DialogTitle>Alterar senha</DialogTitle>
            <DialogDescription>
                Para sua segurança, por favor, insira sua senha atual primeiro.
            </DialogDescription>
            </DialogHeader>
            <form onSubmit={handlePasswordChange} className="grid gap-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="current-password">Senha Atual</Label>
                    <Input id="current-password" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="new-password">Nova Senha</Label>
                    <Input id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
                </div>
                <DialogFooter>
                    <Button type="submit" disabled={isSavingPassword}>
                        {isSavingPassword && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSavingPassword ? 'Salvando...' : 'Salvar nova senha'}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
