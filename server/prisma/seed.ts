import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial data...');

  // Clean existing
  await prisma.rating.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.ride.deleteMany({});
  await prisma.driver.deleteMany({});
  await prisma.user.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);

  // Demo Rider
  const rider = await prisma.user.create({
    data: {
      name: 'Rohan Sharma',
      email: 'rider@example.com',
      passwordHash,
      role: 'rider',
      phone: '+91 98765 43210',
    },
  });

  // Demo Driver 1
  const driverUser1 = await prisma.user.create({
    data: {
      name: 'Ramesh Kumar',
      email: 'driver@example.com',
      passwordHash,
      role: 'driver',
      phone: '+91 91234 56789',
    },
  });

  await prisma.driver.create({
    data: {
      userId: driverUser1.id,
      vehicleMake: 'Rapido Bike',
      vehicleModel: 'Bajaj Pulsar 150 (Yellow)',
      plateNumber: 'KA-01-EQ-4821',
      licenseNumber: 'DL-982341-KA',
      isOnline: true,
      currentLat: 12.9716,
      currentLng: 77.5946,
      ratingAvg: 4.9,
      totalRides: 142,
    },
  });

  // Demo Driver 2
  const driverUser2 = await prisma.user.create({
    data: {
      name: 'Suresh Gowda',
      email: 'driver2@example.com',
      passwordHash,
      role: 'driver',
      phone: '+91 99887 76655',
    },
  });

  await prisma.driver.create({
    data: {
      userId: driverUser2.id,
      vehicleMake: 'Rapido Auto',
      vehicleModel: 'RE Compact Auto (Yellow/Black)',
      plateNumber: 'KA-03-MK-9900',
      licenseNumber: 'DL-772104-KA',
      isOnline: true,
      currentLat: 12.9784,
      currentLng: 77.6408,
      ratingAvg: 4.95,
      totalRides: 310,
    },
  });

  console.log('Seeding finished successfully.');
  console.log('Demo Rider: rider@example.com / password123');
  console.log('Demo Driver 1: driver@example.com / password123');
  console.log('Demo Driver 2: driver2@example.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
