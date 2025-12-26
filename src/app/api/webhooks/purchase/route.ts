'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

// Initialize Firebase Admin SDK
// A inicialização é movida para dentro da função para ser chamada sob demanda.
// const db = getFirestore();

interface PurchaseWebhookPayload {
  publicKey: string; // A chave pública da operação, ESSENCIAL.
  revenueCents: number; // O faturamento da compra em centavos, ESSENCIAL.
  // O restante do payload pode ter qualquer formato, dependendo do gateway.
  // Usamos [key: string]: any; para capturar todos os outros campos.
  [key: string]: any;
}

/**
 * Lida com webhooks de provedores de pagamento para rastrear compras.
 * Este é um método mais confiável do que eventos de pixel do lado do cliente.
 * 
 * Para adaptar ao seu gateway:
 * 1. Configure a URL deste webhook no seu provedor de pagamento.
 * 2. Certifique-se de que o payload enviado pelo gateway contenha os campos:
 *    - `publicKey`: A chave pública da sua operação no FunnelControl.
 *    - `revenueCents`: O valor da venda em centavos.
 * 3. Se os nomes dos campos forem diferentes (ex: `public_key` ou `amount`),
 *    você precisará ajustar o código abaixo para mapear os nomes corretos.
 */
export async function POST(req: NextRequest) {
  try {
    initializeAdminApp();
    const db = getFirestore();
    const body = (await req.json()) as PurchaseWebhookPayload;

    const { publicKey, revenueCents, ...restPayload } = body;

    if (!publicKey || revenueCents === undefined) {
      return NextResponse.json({ error: 'Os campos `publicKey` e `revenueCents` são obrigatórios.' }, { status: 400 });
    }

    // 1. Encontrar a operação associada à chave pública
    const publicKeysQuery = db.collection('publicKeys').where('publicKey', '==', publicKey).limit(1);
    const publicKeySnapshot = await publicKeysQuery.get();

    if (publicKeySnapshot.empty) {
      return NextResponse.json({ error: 'Chave pública inválida.' }, { status: 403 });
    }
    
    const publicKeyDoc = publicKeySnapshot.docs[0];
    const { ownerId, operationId } = publicKeyDoc.data()!;
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);

    // 2. Criar o evento de compra
    const eventId = db.collection('events').doc().id;
    const eventData = {
      type: 'purchase',
      source: 'webhook', // Diferencia de eventos baseados em pixel
      ts: FieldValue.serverTimestamp(),
      day: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      payload: {
        revenueCents,
        // Salva todo o resto do payload do webhook para auditoria e flexibilidade
        ...restPayload, 
      },
      operationId,
      ownerId,
    };

    const eventRef = operationRef.collection('events').doc(eventId);

    // 3. Atualizar as estatísticas diárias em um batch
    const statsDayId = eventData.day;
    const statsDayRef = operationRef.collection('statsDays').doc(statsDayId);

    const batch = db.batch();
    
    batch.set(eventRef, eventData);

    const increments = {
      'purchases': FieldValue.increment(1),
      'revenueCents': FieldValue.increment(Number(revenueCents) || 0),
      'eventsCounts.purchase': FieldValue.increment(1),
    };

    batch.set(statsDayRef, increments, { merge: true });

    await batch.commit();

    return NextResponse.json({ success: true, eventId }, { status: 201 });

  } catch (error: any) {
    console.error('Erro no Webhook de Compra:', error);
    return NextResponse.json({ error: 'Erro Interno do Servidor', details: error.message }, { status: 500 });
  }
}
