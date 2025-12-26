'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

export async function GET(req: NextRequest) {
    try {
        initializeAdminApp();
        const db = getFirestore();

        const { searchParams } = new URL(req.url);
        const publicKey = searchParams.get('key');

        if (!publicKey) {
            return NextResponse.json({ error: 'Public key (key) is required in the URL parameter.' }, { status: 400 });
        }

        const publicKeysQuery = db.collection('publicKeys').where('publicKey', '==', publicKey).limit(1);
        const publicKeySnapshot = await publicKeysQuery.get();

        if (publicKeySnapshot.empty) {
            return NextResponse.json({ error: 'Invalid public key.' }, { status: 403 });
        }

        const publicKeyDoc = publicKeySnapshot.docs[0];
        const { ownerId, operationId } = publicKeyDoc.data()!;

        const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
        const operationDoc = await operationRef.get();

        if (!operationDoc.exists) {
            return NextResponse.json({ error: 'Operation not found.' }, { status: 404 });
        }

        const operationData = operationDoc.data();
        
        // Return only the public-facing configuration
        const publicConfig = {
            name: operationData?.name,
            domain: operationData?.domain,
            template: operationData?.template,
            config: operationData?.config || {},
            steps: operationData?.steps || [],
            publicKey: operationData?.publicKey,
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
