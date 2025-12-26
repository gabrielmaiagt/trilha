'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

// Initialize Firebase Admin SDK
// initializeAdminApp(); - Moved initialization to inside the function
// const db = getFirestore(); - Moved initialization to inside the function
// const auth = getAuth(); - Moved initialization to inside the function

type UtmReport = {
    [campaign: string]: {
        visitors: Set<string>; // Set of sessionIds
        sales: number;
        revenue: number;
    }
}

export async function GET(req: NextRequest) {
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

    try {
        const operationRef = db.doc(`users/${userId}/operations/${operationId}`);
        const operationDoc = await operationRef.get();
        if (!operationDoc.exists || operationDoc.data()?.ownerId !== userId) {
            return NextResponse.json({ error: 'Operation not found or access denied' }, { status: 404 });
        }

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
