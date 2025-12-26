'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, serverTimestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

const getTemplateSteps = (template: string, db: ReturnType<typeof getFirestore>) => {
    const randomId = () => db.collection('_').doc().id; // Generate a random ID using a dummy collection
    switch (template) {
        case 'lp':
            return [
                { id: randomId(), order: 1, name: 'Landing Page', stepSlug: 'lp', matchType: 'URL', matchValue: '/' },
                { id: randomId(), order: 2, name: 'Checkout', stepSlug: 'checkout', matchType: 'URL', matchValue: '/checkout' },
                { id: randomId(), order: 3, name: 'Obrigado', stepSlug: 'obrigado', matchType: 'URL', matchValue: '/obrigado' },
            ];
        case 'vsl':
            return [
                { id: randomId(), order: 1, name: 'VSL', stepSlug: 'vsl', matchType: 'URL', matchValue: '/' },
                { id: randomId(), order: 2, name: 'CTA Click', stepSlug: 'cta', matchType: 'EVENT', matchValue: 'cta_click' },
                { id: randomId(), order: 3, name: 'Purchase', stepSlug: 'purchase', matchType: 'EVENT', matchValue: 'purchase' },
            ];
        case 'quiz':
            return [
                { id: randomId(), order: 1, name: 'Visita Quiz', stepSlug: 'quiz-start', matchType: 'URL', matchValue: '/quiz' },
                { id: randomId(), order: 2, name: 'Pergunta 1', stepSlug: 'q1', matchType: 'STEP_SLUG', matchValue: 'q1' },
                { id: randomId(), order: 3, name: 'Pergunta 2', stepSlug: 'q2', matchType: 'STEP_SLUG', matchValue: 'q2' },
                { id: randomId(), order: 4, name: 'Resultado', stepSlug: 'result', matchType: 'STEP_SLUG', matchValue: 'result' },
                { id: randomId(), order: 5, name: 'Compra', stepSlug: 'purchase', matchType: 'EVENT', matchValue: 'purchase' },
            ];
        case 'multistep':
            return [
                { id: randomId(), order: 1, name: 'Formulário', stepSlug: 'form-start', matchType: 'URL', matchValue: '/form' },
                { id: randomId(), order: 2, name: 'Etapa 1', stepSlug: 's1', matchType: 'STEP_SLUG', matchValue: 's1' },
                { id: randomId(), order: 3, name: 'Etapa 2', stepSlug: 's2', matchType: 'STEP_SLUG', matchValue: 's2' },
                { id: randomId(), order: 4, name: 'Finalizado', stepSlug: 'done', matchType: 'STEP_SLUG', matchValue: 'done' },
            ];
        default:
            return [];
    }
};

export async function POST(req: NextRequest) {
    try {
        initializeAdminApp();
        const db = getFirestore();
        const auth = getAuth();
            
        const authToken = req.headers.get('authorization')?.split('Bearer ')[1];
        if (!authToken) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const decodedToken = await auth.verifyIdToken(authToken);
        const userId = decodedToken.uid;

        const { name, domain, template } = await req.json();

        if (!name || !domain || !template) {
            return NextResponse.json({ error: 'Campos obrigatórios ausentes.' }, { status: 400 });
        }

        // Generate references and IDs first
        const operationCollection = db.collection(`users/${userId}/operations`);
        const newOperationRef = operationCollection.doc();
        const operationId = newOperationRef.id;
        
        // Generate a unique public key
        const uniqueIdForPublicKey = db.collection('_').doc().id;
        const publicKey = `fc_pk_${uniqueIdForPublicKey}`;
        const publicKeyRef = db.collection('publicKeys').doc(publicKey);

        const operationData = {
            operationId: operationId,
            ownerId: userId,
            name: name,
            domain: domain,
            template: template,
            timezone: 'America/Sao_Paulo',
            currency: 'BRL',
            publicKey: publicKey,
            steps: getTemplateSteps(template, db),
            config: {},
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };

        const publicKeyData = {
            publicKey: publicKey,
            ownerId: userId,
            operationId: operationId,
            createdAt: serverTimestamp(),
        };

        // Use a batch to write both documents atomically
        const batch = db.batch();
        batch.set(newOperationRef, operationData);
        batch.set(publicKeyRef, publicKeyData);
        await batch.commit();

        return NextResponse.json({ success: true, operationId: operationId }, { status: 201 });

    } catch (error: any) {
        console.error('API Error - Create Operation:', error);
        return NextResponse.json({ error: 'Erro interno do servidor.', details: error.message }, { status: 500 });
    }
}
