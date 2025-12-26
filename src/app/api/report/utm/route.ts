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
        const requestorId = decodedToken.uid;
        
        const { searchParams } = new URL(req.url);
        const operationId = searchParams.get('operationId');
        const ownerId = searchParams.get('ownerId');
        const from = searchParams.get('from');
        const to = searchParams.get('to');

        if (!operationId || !from || !to || !ownerId) {
            return NextResponse.json({ error: 'Missing required parameters: operationId, ownerId, from, to' }, { status: 400 });
        }
        
        // Security Check: Allow if the requestor is the owner OR if the requestor is an admin.
        if (ownerId !== requestorId && !decodedToken.admin) {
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

    } catch (error: any) {
        console.error("UTM Report Error:", error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}
