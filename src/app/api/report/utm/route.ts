'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

type UtmReport = {
    [campaign: string]: {
        visitors: Set<string>; // Set of sessionIds
        sales: number;
        revenue: number;
    }
}

export async function GET(req: NextRequest) {
    try {
        initializeAdminApp();
        const db = getFirestore();
        const auth = getAuth();

        const authToken = req.headers.get('authorization')?.split('Bearer ')[1];
        if (!authToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let decodedToken;
        try {
            decodedToken = await auth.verifyIdToken(authToken);
        } catch (error) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }
        const userId = decodedToken.uid;
        
        const { searchParams } = new URL(req.url);
        const operationId = searchParams.get('operationId');
        const from = searchParams.get('from');
        const to = searchParams.get('to');

        if (!operationId || !from || !to) {
            return NextResponse.json({ error: 'Missing required parameters: operationId, from, to' }, { status: 400 });
        }

        // We need to find the owner of the operation first, especially for admin access
        const opsSnap = await db.collectionGroup('operations').where('operationId', '==', operationId).limit(1).get();

        if (opsSnap.empty) {
            return NextResponse.json({ error: 'Operation not found' }, { status: 404 });
        }
        
        const operationData = opsSnap.docs[0].data();
        const ownerId = operationData.ownerId;
        
        // Security Check: owner or admin
        if (ownerId !== userId && !decodedToken.admin) {
            return NextResponse.json({ error: 'Access denied' }, { status: 403 });
        }
        
        const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
        const fromDate = new Date(from);
        const toDate = new Date(to);

        const eventsRef = operationRef.collection('events');
        const q = eventsRef
            .where('ts', '>=', Timestamp.fromDate(fromDate))
            .where('ts', '<=', Timestamp.fromDate(toDate));

        const snapshot = await q.get();

        if (snapshot.empty) {
            return NextResponse.json([]);
        }

        const report: UtmReport = {};

        snapshot.forEach(doc => {
            const event = doc.data();
            const campaign = event.utm?.utm_campaign || '(not set)';

            if (!report[campaign]) {
                report[campaign] = {
                    visitors: new Set(),
                    sales: 0,
                    revenue: 0,
                };
            }

            if (event.isNewSession) {
                report[campaign].visitors.add(event.sessionId);
            }
            
            if (event.type === 'purchase' && event.payload?.revenueCents) {
                report[campaign].sales += 1;
                report[campaign].revenue += Number(event.payload.revenueCents);
            }
        });

        const result = Object.entries(report).map(([campaign, data]) => ({
            campaign,
            visitors: data.visitors.size,
            sales: data.sales,
            conversionRate: data.visitors.size > 0 ? (data.sales / data.visitors.size) * 100 : 0,
            revenue: data.revenue
        }));
        
        return NextResponse.json(result);

    } catch (error) {
        console.error("UTM Report Error:", error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
