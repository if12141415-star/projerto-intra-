import type { Request, Response } from 'express';
import { dbService } from './lib/db';
import { antiCheat } from './lib/antiCheat';
import { checkRateLimit, getClientIp } from './lib/rateLimit';
import { PaymentOrder } from '../src/types';

export default async function handler(req: Request, res: Response): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const ip = getClientIp(req);

  // POST /api/payments?action=create or POST /api/payments?action=confirm
  if (req.method === 'POST') {
    const action = req.query.action as string || 'create';

    // CONFIRM PAYMENT (Webhook / manual confirmation)
    if (action === 'confirm') {
      try {
        const { paymentId } = req.body || {};
        if (!paymentId) {
          res.status(400).json({ error: 'ID do pagamento não informado.' });
          return;
        }

        const result = await dbService.confirmPaymentOrder(paymentId);
        if (!result) {
          res.status(404).json({ error: 'Ordem de pagamento não encontrada ou perfil inválido.' });
          return;
        }

        res.json({
          success: true,
          message: 'Pagamento confirmado! O perfil agora está em destaque patrocinado.',
          payment: result.payment,
          currentPosition: result.currentPosition,
          totalPaid: result.totalPaid,
        });
      } catch (error: any) {
        console.error('Error confirming payment:', error);
        res.status(500).json({ error: 'Erro ao confirmar pagamento.' });
      }
      return;
    }

    // CREATE PAYMENT ORDER
    try {
      const rateCheck = checkRateLimit(`payment-create:${ip}`, { windowMs: 60 * 1000, maxRequests: 10 });
      if (!rateCheck.allowed) {
        res.status(429).json({ error: rateCheck.error });
        return;
      }

      const { profileId, amount, paymentMethod } = req.body || {};

      if (!profileId || !amount) {
        res.status(400).json({ error: 'Perfil e valor de destaque são obrigatórios.' });
        return;
      }

      // Anti-cheat validation on monetary amount
      const safeAmount = antiCheat.validateHighlightAmount(amount);

      const profile = await dbService.getProfileById(profileId);
      if (!profile) {
        res.status(404).json({ error: 'Perfil não encontrado.' });
        return;
      }

      const paymentId = `pay-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const pixCode = `00020126580014BR.GOV.BCB.PIX0136${paymentId}520400005303986540${safeAmount.toFixed(2)}5802BR5913SOCIALBATTLE6009SAOPAULO62070503***6304${Math.floor(1000 + Math.random() * 9000)}`;

      const paymentOrder: PaymentOrder = {
        id: paymentId,
        profileId,
        userId: profile.userId || 'user-guest',
        amount: safeAmount,
        currency: 'BRL',
        status: 'pending',
        paymentMethod: paymentMethod || 'pix',
        pixCode,
        pixQrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(pixCode)}`,
        createdAt: new Date().toISOString(),
        profileSnapshot: {
          username: profile.username,
          platform: profile.platform,
          avatarUrl: profile.avatarUrl,
          creatorName: profile.creatorName,
        }
      };

      const savedOrder = await dbService.createPaymentOrder(paymentOrder);

      res.json({
        order: savedOrder,
        message: 'Ordem de pagamento gerada com sucesso. Aguardando confirmação.',
      });
    } catch (error: any) {
      console.error('Error creating payment:', error);
      res.status(500).json({ error: error.message || 'Erro ao gerar ordem de pagamento.' });
    }
    return;
  }

  // GET /api/payments?id=...
  if (req.method === 'GET') {
    const id = req.query.id as string;
    if (!id) {
      res.status(400).json({ error: 'ID do pagamento não informado.' });
      return;
    }

    const order = await dbService.getPaymentOrder(id);
    if (!order) {
      res.status(404).json({ error: 'Ordem não encontrada.' });
      return;
    }

    res.json({ order });
    return;
  }

  res.status(405).json({ error: 'Método não permitido.' });
}
