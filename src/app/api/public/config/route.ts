'use server';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/admin';

/**
 * Endpoint público para buscar a configuração de uma operação.
 * Usado por sites de clientes para obter dinamicamente configurações de funil,
 * como etapas, URLs de checkout, conteúdo de upsell, etc.
 *
 * A autenticação é feita através da `publicKey` fornecida como um parâmetro de consulta.
 */
export async function GET(req: NextRequest) {
  try {
    initializeAdminApp();
    const db = getFirestore();

    const { searchParams } = new URL(req.url);
    const publicKey = searchParams.get('key');

    if (!publicKey) {
      return NextResponse.json({ error: 'A chave pública (key) é obrigatória.' }, { status: 400 });
    }

    // 1. Encontrar a `publicKey` na coleção de chaves.
    const publicKeysQuery = db.collection('publicKeys').where('publicKey', '==', publicKey).limit(1);
    const publicKeySnapshot = await publicKeysQuery.get();

    if (publicKeySnapshot.empty) {
      return NextResponse.json({ error: 'Chave pública inválida ou não encontrada.' }, { status: 404 });
    }

    // 2. Obter os IDs de dono e operação associados.
    const publicKeyData = publicKeySnapshot.docs[0].data();
    const { ownerId, operationId } = publicKeyData;

    if (!ownerId || !operationId) {
        return NextResponse.json({ error: 'Configuração de chave inválida.' }, { status: 500 });
    }

    // 3. Buscar o documento da operação.
    const operationRef = db.doc(`users/${ownerId}/operations/${operationId}`);
    const operationDoc = await operationRef.get();

    if (!operationDoc.exists) {
        return NextResponse.json({ error: 'Operação não encontrada.' }, { status: 404 });
    }

    const operationData = operationDoc.data();

    // 4. Retornar apenas os campos públicos e seguros (steps e config).
    const publicConfig = {
      steps: operationData?.steps || [],
      config: operationData?.config || {},
      // Adicione outros campos públicos aqui, se necessário.
      // NUNCA retorne dados sensíveis como chaves de API, dados do dono, etc.
    };

    return NextResponse.json(publicConfig, {
      headers: {
        'Access-Control-Allow-Origin': '*', // Permite que qualquer domínio acesse esta API
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300', // Cache de 1 minuto
      }
    });

  } catch (error: any) {
    console.error('Erro na API de Config Pública:', error);
    return NextResponse.json({ error: 'Erro Interno do Servidor', details: error.message }, { status: 500 });
  }
}

// Lidar com requisições CORS preflight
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
