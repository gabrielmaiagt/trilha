'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

// Initialize Firebase Admin SDK
initializeAdminApp();
const db = getFirestore();

interface PurchaseWebhookPayload {
  publicKey: string; // The public key of the operation
  revenueCents: number; // The revenue from the purchase in cents
  // You can add other fields sent by your payment provider, e.g.,
  // transactionId, customerEmail, etc. and save them in the event payload.
  [key: string]: any;
}

/**
 * Handles incoming webhooks from payment providers to track purchases.
 * This is a more reliable method for tracking sales than client-side pixel events.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PurchaseWebhookPayload;

    const { publicKey, revenueCents, ...restPayload } = body;

    if (!publicKey || revenueCents === undefined) {
      return NextResponse.json({ error: 'Missing publicKey or revenueCents' }, { status: 400 });
    }

    // 1. Find the operation associated with the public key
    const publicKeyRef = db.collection('publicKeys').doc(publicKey);
    const publicKeyDoc = await publicKeyRef.get();

    if (!publicKeyDoc.exists) {
      return NextResponse.json({ error: 'Invalid public key' }, { status: 403 });
    }

    const { ownerId, operationId } = publicKeyDoc.data()!;
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);

    // 2. Create the purchase event
    const eventId = db.collection('events').doc().id;
    const eventData = {
      type: 'purchase',
      source: 'webhook', // Differentiate from pixel-based events
      ts: FieldValue.serverTimestamp(),
      day: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      payload: {
        revenueCents,
        ...restPayload,
      },
      operationId,
      ownerId,
    };

    const eventRef = operationRef.collection('events').doc(eventId);

    // 3. Update the daily statistics in a batch write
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
    console.error('Purchase Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
  }
}
