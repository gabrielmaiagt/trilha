'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const publicKey = searchParams.get('key');

        if (!publicKey) {
            return NextResponse.json({ error: 'Public key is required' }, { status: 400 });
        }

        // Initialize Admin SDK inside the handler
        initializeAdminApp();
        const db = getFirestore();

        // 1. Find the operation details from the public key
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

        // 3. Return only the public-safe configuration (steps and config object)
        const publicConfig = {
            steps: operationData.steps || [],
            config: operationData.config || {},
        };

        return NextResponse.json(publicConfig);

    } catch (error: any) {
        console.error('Public Config API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
