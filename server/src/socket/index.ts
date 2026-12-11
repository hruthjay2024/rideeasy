import { Server, Socket } from 'socket.io';
import { prisma } from '../config/prisma';

export function setupSocketIO(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Driver updates current location live
    socket.on('driver:location_update', async (data: { userId: string; lat: number; lng: number }) => {
      try {
        const { userId, lat, lng } = data;
        if (!userId || lat === undefined || lng === undefined) return;

        // Update database
        const driver = await prisma.driver.findUnique({ where: { userId } });
        if (driver) {
          await prisma.driver.update({
            where: { id: driver.id },
            data: { currentLat: lat, currentLng: lng },
          });
        }

        // Broadcast to all connected riders
        io.emit('driver:location_changed', {
          userId,
          lat,
          lng,
          vehicleMake: driver?.vehicleMake,
          vehicleModel: driver?.vehicleModel,
          plateNumber: driver?.plateNumber,
        });
      } catch (err) {
        console.error('Socket location update error:', err);
      }
    });

    // Join room for specific ride updates
    socket.on('ride:join', (rideId: string) => {
      socket.join(`ride:${rideId}`);
      console.log(`[Socket] Client ${socket.id} joined room ride:${rideId}`);
    });

    // Driver toggles online / offline
    socket.on('driver:status_change', (data: { userId: string; isOnline: boolean }) => {
      io.emit('driver:status_changed', data);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
}
