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
            return NextResponse.json({ error: 'Public key is required' }, { status: 400 });
        }

        // 1. Find the operation associated with the public key
        const publicKeyQuery = db.collection('publicKeys').where('publicKey', '==', publicKey).limit(1);
        const publicKeySnapshot = await publicKeyQuery.get();

        if (publicKeySnapshot.empty) {
            return NextResponse.json({ error: 'Invalid public key' }, { status: 403 });
        }

        const publicKeyData = publicKeySnapshot.docs[0].data();
        const { ownerId, operationId } = publicKeyData;

        // 2. Fetch the operation document
        const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
        const operationDoc = await operationRef.get();

        if (!operationDoc.exists) {
            return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
        }

        const operationData = operationDoc.data();

        // 3. Return the public-facing config
        const publicConfig = {
            steps: operationData?.steps || [],
            config: operationData?.config || {},
        };

        return NextResponse.json(publicConfig);

    } catch (error: any) {
        console.error('Public Config API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
