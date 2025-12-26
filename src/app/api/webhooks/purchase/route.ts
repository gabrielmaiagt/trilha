'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

interface PurchaseWebhookPayload {
  // We expect any payload, but revenueCents is still useful if present
  revenueCents?: number;
  [key: string]: any;
}

/**
 * Handles webhooks from payment providers to track purchases.
 * This is a more reliable method than client-side pixel events.
 * 
 * To adapt to your gateway:
 * 1. Configure this webhook URL in your payment provider.
 * 2. Ensure the URL includes the operation's public key as a query parameter:
 *    `.../api/webhooks/purchase?key=fc_pk_...`
 * 3. The system will attempt to find a `revenueCents` field in the payload.
 *    If your gateway uses a different field name (e.g., `amount`), you may
 *    need to adjust the code below to map the correct field.
 */
export async function POST(req: NextRequest) {
  try {
    initializeAdminApp();
    const db = getFirestore();
    
    // 1. Extract public key from the URL query parameter
    const { searchParams } = new URL(req.url);
    const publicKey = searchParams.get('key');
    
    if (!publicKey) {
      return NextResponse.json({ error: 'A chave pública (key) é obrigatória no parâmetro da URL.' }, { status: 400 });
    }
    
    const body = (await req.json()) as PurchaseWebhookPayload;

    // Attempt to extract revenue from common fields, fall back to 0
    const revenueCents = body.revenueCents ?? body.amount_cents ?? body.amount ?? 0;

    // 2. Find the operation associated with the public key
    const publicKeysQuery = db.collection('publicKeys').where('publicKey', '==', publicKey).limit(1);
    const publicKeySnapshot = await publicKeysQuery.get();

    if (publicKeySnapshot.empty) {
      return NextResponse.json({ error: 'Chave pública inválida.' }, { status: 403 });
    }
    
    const publicKeyDoc = publicKeySnapshot.docs[0];
    const { ownerId, operationId } = publicKeyDoc.data()!;
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);

    // 3. Create the purchase event
    const eventId = db.collection('events').doc().id;
    const eventData = {
      type: 'purchase',
      source: 'webhook', // Differentiates from pixel-based events
      ts: FieldValue.serverTimestamp(),
      day: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      payload: {
        revenueCents: Number(revenueCents) || 0,
        // Save the entire webhook payload for audit and flexibility
        webhookData: body, 
      },
      operationId,
      ownerId,
    };

    const eventRef = operationRef.collection('events').doc(eventId);

    // 4. Update daily stats in a batch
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
