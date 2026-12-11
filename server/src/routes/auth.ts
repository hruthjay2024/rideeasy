import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'ride_easy_super_secret_jwt_key_2026';

// POST /api/auth/signup
router.post('/signup', async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, password, role, phone, vehicleMake, vehicleModel, plateNumber, licenseNumber } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: role.toLowerCase(),
        phone: phone || null,
      },
    });

    let driverProfile = null;
    if (role.toLowerCase() === 'driver') {
      driverProfile = await prisma.driver.create({
        data: {
          userId: user.id,
          vehicleMake: vehicleMake || 'RideEasy Bike',
          vehicleModel: vehicleModel || 'Bajaj Pulsar 150',
          plateNumber: plateNumber || 'KA-01-EQ-1000',
          licenseNumber: licenseNumber || 'DL-908123-KA',
          isOnline: true,
          currentLat: 12.9716,
          currentLng: 77.5946,
        },
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverProfile,
      },
      token,
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Failed to create user' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { driverProfile: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverProfile: user.driverProfile,
      },
      token,
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { driverProfile: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        driverProfile: user.driverProfile,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// PATCH /api/auth/driver-status
router.patch('/driver-status', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { isOnline, lat, lng } = req.body;

    const driver = await prisma.driver.findUnique({ where: { userId } });
    if (!driver) {
      return res.status(404).json({ error: 'Driver profile not found' });
    }

    const updatedDriver = await prisma.driver.update({
      where: { id: driver.id },
      data: {
        isOnline: isOnline !== undefined ? isOnline : driver.isOnline,
        currentLat: lat !== undefined ? lat : driver.currentLat,
        currentLng: lng !== undefined ? lng : driver.currentLng,
      },
    });

    return res.json({ driver: updatedDriver });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update driver status' });
  }
});

export default router;
