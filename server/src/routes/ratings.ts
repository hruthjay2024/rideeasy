import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/ratings
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const ratedById = req.user?.id;
    if (!ratedById) return res.status(401).json({ error: 'Unauthorized' });

    const { rideId, ratedUserId, score, comment } = req.body;

    if (!rideId || !ratedUserId || !score) {
      return res.status(400).json({ error: 'rideId, ratedUserId, and score are required' });
    }

    if (score < 1 || score > 5) {
      return res.status(400).json({ error: 'Score must be between 1 and 5' });
    }

    const rating = await prisma.rating.create({
      data: {
        rideId,
        ratedById,
        ratedUserId,
        score: parseInt(score, 10),
        comment: comment || null,
      },
    });

    // Recalculate average rating for the target user (if driver)
    const targetUser = await prisma.user.findUnique({
      where: { id: ratedUserId },
      include: { driverProfile: true },
    });

    if (targetUser && targetUser.driverProfile) {
      const allRatings = await prisma.rating.findMany({
        where: { ratedUserId },
      });

      const avgScore =
        allRatings.reduce((acc, r) => acc + r.score, 0) / allRatings.length;

      await prisma.driver.update({
        where: { id: targetUser.driverProfile.id },
        data: { ratingAvg: parseFloat(avgScore.toFixed(2)) },
      });
    }

    return res.status(201).json({ success: true, rating });
  } catch (error: any) {
    console.error('Submit rating error:', error);
    return res.status(500).json({ error: 'Failed to submit rating' });
  }
});

export default router;
