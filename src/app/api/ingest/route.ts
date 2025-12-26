'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

// Initialize Firebase Admin SDK
// initializeAdminApp(); - Moved initialization to inside the function
// const db = getFirestore(); - Moved initialization to inside the function

interface IngestPayload {
  key: string; // publicKey
  type: string;
  tsClient: number;
  sessionId: string;
  isNewSession: boolean;
  path: string;
  referrer: string;
  utm: Record<string, string>;
  payload?: any;
  userAgent?: string;
  screen?: { width: number; height: number };
}

type Step = {
    id: string;
    order: number;
    name: string;
    stepSlug: string;
    matchType: 'URL' | 'REGEX' | 'EVENT' | 'STEP_SLUG';
    matchValue: string;
};


// Helper to determine the matched step based on the event and operation config
const getMatchedStepId = (
  event: IngestPayload,
  steps: Step[]
): string | undefined => {
  if (!steps || steps.length === 0) {
    return undefined;
  }

  // Sort steps by order to ensure correct matching priority
  const sortedSteps = [...steps].sort((a, b) => a.order - b.order);

  for (const step of sortedSteps) {
    switch (step.matchType) {
      case 'URL':
        if (event.type === 'page_view' && event.path === step.matchValue) {
          return step.id;
        }
        break;
      case 'REGEX':
        try {
          if (
            event.type === 'page_view' &&
            new RegExp(step.matchValue).test(event.path)
          ) {
            return step.id;
          }
        } catch (e) {
          console.error(`Invalid regex for step ${step.id}:`, step.matchValue);
        }
        break;
      case 'EVENT':
        if (event.type === step.matchValue) {
          return step.id;
        }
        break;
      case 'STEP_SLUG':
        if (
          event.type === 'step_view' &&
          event.payload?.stepSlug === step.matchValue
        ) {
          return step.id;
        }
        break;
    }
  }

  return undefined;
};


export async function POST(req: NextRequest) {
  try {
    initializeAdminApp();
    const db = getFirestore();
    const body = (await req.json()) as IngestPayload;

    if (!body.key || !body.type || !body.sessionId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Validate publicKey
    const publicKeyRef = db.collection('publicKeys').doc(body.key);
    const publicKeyDoc = await publicKeyRef.get();

    if (!publicKeyDoc.exists) {
      return NextResponse.json({ error: 'Invalid public key' }, { status: 403 });
    }

    const { ownerId, operationId } = publicKeyDoc.data()!;
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
    const operationDoc = await operationRef.get();
    const operationData = operationDoc.data();

    if (!operationData) {
        return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
    }
    
    // 2. Determine matchedStepId
    const matchedStepId = getMatchedStepId(body, operationData.steps);

    // 3. Prepare event document
    const eventId = db.collection('events').doc().id;
    const eventData = {
      type: body.type,
      ts: FieldValue.serverTimestamp(),
      day: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      sessionId: body.sessionId,
      isNewSession: body.isNewSession,
      path: body.path,
      referrer: body.referrer,
      utm: body.utm || {},
      payload: body.payload || {},
      matchedStepId: matchedStepId || null,
      operationId, // for easier querying if needed
      ownerId,
    };

    const eventRef = operationRef.collection('events').doc(eventId);
    
    // 4. Save event and update daily stats in a transaction/batch
    const statsDayId = eventData.day;
    const statsDayRef = operationRef.collection('statsDays').doc(statsDayId);

    const batch = db.batch();
    batch.set(eventRef, eventData);

    // Prepare increments
    const increments: { [key: string]: FieldValue } = {
        [`eventsCounts.${body.type}`]: FieldValue.increment(1),
    };

    if (body.type === 'page_view') {
        increments['pageViews'] = FieldValue.increment(1);
        if (body.isNewSession) {
            increments['sessions'] = FieldValue.increment(1);
        }
    }

    if (matchedStepId) {
        increments[`stepCounts.${matchedStepId}`] = FieldValue.increment(1);
    }
    
    if (body.type === 'purchase' && body.payload?.revenueCents) {
        increments['purchases'] = FieldValue.increment(1);
        increments['revenueCents'] = FieldValue.increment(Number(body.payload.revenueCents) || 0);
    }
    
    if (body.type === 'scroll_depth' && body.payload?.depth) {
        const pathKey = body.path.replace(/\//g, '_') || 'home'; // Sanitize path for Firestore key
        increments[`scroll.${pathKey}.${body.payload.depth}`] = FieldValue.increment(1);
    }

    if (body.type === 'faq_click' && body.payload?.label) {
        const labelKey = body.payload.label.replace(/[.$#[\]/]/g, '_'); // Sanitize label
        increments[`faqClicks.${labelKey}`] = FieldValue.increment(1);
    }

    batch.set(statsDayRef, increments, { merge: true });

    // Mark pixel as verified on test event
    if(body.type === 'install_test') {
      batch.update(operationRef, { pixelVerified: true });
    }

    await batch.commit();

    return NextResponse.json({ success: true, eventId }, { status: 201 });

  } catch (error: any) {
    console.error('Ingest API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// Handle CORS preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
