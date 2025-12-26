'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

// Initialize Firebase Admin SDK
initializeAdminApp();
const db = getFirestore();

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const publicKey = searchParams.get('key');

  if (!publicKey) {
    return NextResponse.json({ error: 'Public key is required' }, { status: 400 });
  }

  try {
    // 1. Validate publicKey and get operation details
    const publicKeyRef = db.collection('publicKeys').doc(publicKey);
    const publicKeyDoc = await publicKeyRef.get();

    if (!publicKeyDoc.exists) {
      return NextResponse.json({ error: 'Invalid public key' }, { status: 403 });
    }

    const { ownerId, operationId } = publicKeyDoc.data()!;

    // 2. Fetch the operation document
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
    const operationDoc = await operationRef.get();

    if (!operationDoc.exists) {
      return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
    }

    const operationData = operationDoc.data();

    // 3. Return the public-safe configuration
    const publicConfig = {
      template: operationData?.template,
      steps: operationData?.steps || [],
      config: operationData?.config || {},
    };

    return NextResponse.json(publicConfig, {
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
        }
    });

  } catch (error: any) {
    console.error('Public Config API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// Handle CORS preflight requests
export async function OPTIONS() {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }
