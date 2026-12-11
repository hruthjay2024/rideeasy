import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { io } from '../index';

const router = Router();

// Calculate distance in kilometers between two lat/lng pairs
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

// POST /api/rides/estimate
router.post('/estimate', async (req: AuthRequest, res: Response) => {
  try {
    const { pickupLat, pickupLng, dropoffLat, dropoffLng } = req.body;

    if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) {
      return res.status(400).json({ error: 'Pickup and dropoff coordinates are required' });
    }

    const distanceKm = haversineDistance(pickupLat, pickupLng, dropoffLat, dropoffLng);
    const durationMin = Math.max(5, Math.round(distanceKm * 2.5 + 4)); // estimated duration

    const options = [
      {
        type: 'bike',
        name: 'RideEasy Bike',
        description: 'Quickest & lowest fare 1-seater bike ride',
        capacity: 1,
        fare: Math.round(20 + distanceKm * 12 + durationMin * 1.5),
        etaMinutes: 2,
        icon: 'zap',
      },
      {
        type: 'auto',
        name: 'RideEasy Auto',
        description: 'Hassle-free 3-wheeler auto rickshaw',
        capacity: 3,
        fare: Math.round(30 + distanceKm * 16 + durationMin * 2.0),
        etaMinutes: 4,
        icon: 'shield',
      },
      {
        type: 'cab',
        name: 'RideEasy Cab',
        description: 'Comfortable AC Hatchback / Sedan',
        capacity: 4,
        fare: Math.round(50 + distanceKm * 22 + durationMin * 3.0),
        etaMinutes: 5,
        icon: 'car',
      },
    ];

    return res.json({
      distanceKm,
      durationMin,
      options,
    });
  } catch (error: any) {
    console.error('Estimate error:', error);
    return res.status(500).json({ error: 'Failed to estimate fare' });
  }
});

// POST /api/rides/request
router.post('/request', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ error: 'Unauthorized' });

    const {
      pickupAddress,
      dropoffAddress,
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      rideType,
      paymentMethod,
      fare,
      distanceKm,
      durationMin,
    } = req.body;

    // Check if rider already has an active ride
    const existingActiveRide = await prisma.ride.findFirst({
      where: {
        riderId,
        status: { in: ['requested', 'accepted', 'in_progress'] },
      },
    });

    if (existingActiveRide) {
      return res.status(400).json({
        error: 'You already have an active ride request',
        ride: existingActiveRide,
      });
    }

    const ride = await prisma.ride.create({
      data: {
        riderId,
        pickupAddress: pickupAddress || 'Pickup Location',
        dropoffAddress: dropoffAddress || 'Destination Location',
        pickupLat,
        pickupLng,
        dropoffLat,
        dropoffLng,
        rideType: rideType || 'standard',
        paymentMethod: paymentMethod || 'cash',
        fare: fare || 15.0,
        distanceKm: distanceKm || 5.0,
        durationMin: durationMin || 12,
        status: 'requested',
      },
      include: {
        rider: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    // Notify online drivers via socket.io
    io.emit('ride:new_request', ride);

    return res.status(201).json({ ride });
  } catch (error: any) {
    console.error('Request ride error:', error);
    return res.status(500).json({ error: 'Failed to create ride request' });
  }
});

// POST /api/rides/:id/accept
router.post('/:id/accept', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const driverUserId = req.user?.id;
    const { id: rideId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: driverUserId },
      include: { driverProfile: true },
    });

    if (!user || user.role !== 'driver' || !user.driverProfile) {
      return res.status(403).json({ error: 'Only drivers can accept rides' });
    }

    const ride = await prisma.ride.findUnique({ where: { id: rideId } });
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({ error: 'Ride is no longer available' });
    }

    const updatedRide = await prisma.ride.update({
      where: { id: rideId },
      data: {
        driverId: driverUserId,
        status: 'accepted',
        acceptedAt: new Date(),
      },
      include: {
        rider: { select: { id: true, name: true, phone: true } },
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
            driverProfile: true,
          },
        },
      },
    });

    // Broadcast socket status change
    io.emit(`ride:${rideId}:status`, updatedRide);
    io.emit('ride:status_change', updatedRide);

    return res.json({ ride: updatedRide });
  } catch (error: any) {
    console.error('Accept ride error:', error);
    return res.status(500).json({ error: 'Failed to accept ride' });
  }
});

// Helper to generate a deterministic 4-digit OTP PIN for any ride ID
export function getRideOtp(rideId: string): string {
  let hash = 0;
  for (let i = 0; i < rideId.length; i++) {
    hash = (hash * 31 + rideId.charCodeAt(i)) % 9000;
  }
  return String(Math.abs(hash) + 1000);
}

// PATCH /api/rides/:id/status
router.patch('/:id/status', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id: rideId } = req.params;
    const { status, otp } = req.body;

    if (!['in_progress', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid ride status' });
    }

    const ride = await prisma.ride.findUnique({ where: { id: rideId } });
    if (!ride) {
      return res.status(404).json({ error: 'Ride not found' });
    }

    // Require 4-digit OTP verification when starting trip
    if (status === 'in_progress') {
      const expectedOtp = getRideOtp(rideId);
      const providedOtp = otp ? String(otp).trim() : '';
      if (!providedOtp || providedOtp !== expectedOtp) {
        return res.status(400).json({ error: 'Invalid 4-digit OTP. Please verify the rider PIN.' });
      }
    }

    const updateData: any = { status };
    if (status === 'in_progress') updateData.startedAt = new Date();
    if (status === 'completed') updateData.completedAt = new Date();
    if (status === 'cancelled') updateData.cancelledAt = new Date();


    const updatedRide = await prisma.ride.update({
      where: { id: rideId },
      data: updateData,
      include: {
        rider: { select: { id: true, name: true, phone: true } },
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
            driverProfile: true,
          },
        },
      },
    });

    // If completed, increment driver total rides count
    if (status === 'completed' && updatedRide.driverId) {
      const driver = await prisma.driver.findUnique({ where: { userId: updatedRide.driverId } });
      if (driver) {
        await prisma.driver.update({
          where: { id: driver.id },
          data: { totalRides: driver.totalRides + 1 },
        });
      }
    }

    io.emit(`ride:${rideId}:status`, updatedRide);
    io.emit('ride:status_change', updatedRide);

    return res.json({ ride: updatedRide });
  } catch (error: any) {
    console.error('Update status error:', error);
    return res.status(500).json({ error: 'Failed to update status' });
  }
});

// GET /api/rides/active
router.get('/active', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    let activeRide = null;

    if (role === 'rider') {
      activeRide = await prisma.ride.findFirst({
        where: {
          riderId: userId,
          status: { in: ['requested', 'accepted', 'in_progress'] },
        },
        include: {
          driver: {
            select: {
              id: true,
              name: true,
              phone: true,
              driverProfile: true,
            },
          },
          rider: { select: { id: true, name: true, phone: true } },
        },
        orderBy: { requestedAt: 'desc' },
      });
    } else {
      activeRide = await prisma.ride.findFirst({
        where: {
          driverId: userId,
          status: { in: ['accepted', 'in_progress'] },
        },
        include: {
          rider: { select: { id: true, name: true, phone: true } },
          driver: {
            select: {
              id: true,
              name: true,
              phone: true,
              driverProfile: true,
            },
          },
        },
        orderBy: { requestedAt: 'desc' },
      });
    }

    return res.json({ ride: activeRide });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch active ride' });
  }
});

// GET /api/rides/history
router.get('/history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    const whereClause = role === 'rider' ? { riderId: userId } : { driverId: userId };

    const rides = await prisma.ride.findMany({
      where: whereClause,
      include: {
        rider: { select: { id: true, name: true } },
        driver: { select: { id: true, name: true, driverProfile: true } },
        payments: true,
        ratings: true,
      },
      orderBy: { requestedAt: 'desc' },
    });

    return res.json({ rides });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch ride history' });
  }
});

export default router;
