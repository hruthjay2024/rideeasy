import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/payments/create-intent
router.post('/create-intent', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { rideId, amount } = req.body;

    if (!rideId || !amount) {
      return res.status(400).json({ error: 'rideId and amount are required' });
    }

    // Generate mock Stripe PaymentIntent for test mode
    const clientSecret = `pi_mock_${Math.random().toString(36).substring(2, 15)}_secret_${Math.random().toString(36).substring(2, 15)}`;
    const paymentIntentId = `pi_mock_${Math.random().toString(36).substring(2, 15)}`;

    return res.json({
      clientSecret,
      paymentIntentId,
      amount,
      currency: 'inr',
    });
  } catch (error: any) {
    console.error('Create intent error:', error);
    return res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// POST /api/payments/charge
router.post('/charge', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { rideId, amount, paymentMethod, stripePaymentId } = req.body;

    if (!rideId || !amount) {
      return res.status(400).json({ error: 'rideId and amount are required' });
    }

    const ride = await prisma.ride.findUnique({ where: { id: rideId } });
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }

    const payment = await prisma.payment.create({
      data: {
        rideId,
        amount: parseFloat(amount),
        currency: 'inr',
        paymentMethod: paymentMethod || ride.paymentMethod || 'cash',
        status: 'succeeded',
        stripePaymentId: stripePaymentId || `ch_mock_${Math.random().toString(36).substring(2, 10)}`,
      },
    });

    return res.json({
      success: true,
      message: 'Payment completed successfully',
      payment,
    });
  } catch (error: any) {
    console.error('Charge error:', error);
    return res.status(500).json({ error: 'Failed to process charge' });
  }
});

export default router;
