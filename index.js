import express from 'express';
import payload from 'payload';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const app = express();
app.use(express.json());  // Parse JSON bodies for API requests

// Define the Tenants collection
const tenants = {
  slug: 'tenants',
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'createdAt',
      type: 'date',
      defaultValue: () => new Date(),
    },
  ],
};

// Define the Users collection
const users = {
  slug: 'users',
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'email',
      type: 'text',
      unique: true,
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Attendee', value: 'attendee' },
        { label: 'Organizer', value: 'organizer' },
        { label: 'Admin', value: 'admin' },
      ],
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

// Define the Events collection
const events = {
  slug: 'events',
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'description',
      type: 'richText',
    },
    {
      name: 'date',
      type: 'date',
    },
    {
      name: 'capacity',
      type: 'number',
    },
    {
      name: 'organizer',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

// Define the Bookings collection
const bookings = {
  slug: 'bookings',
  fields: [
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Waitlisted', value: 'waitlisted' },
        { label: 'Canceled', value: 'canceled' },
      ],
    },
    {
      name: 'createdAt',
      type: 'date',
      defaultValue: () => new Date(),
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

// Define the Notifications collection
const notifications = {
  slug: 'notifications',
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'booking',
      type: 'relationship',
      relationTo: 'bookings',
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Booking Confirmed', value: 'booking_confirmed' },
        { label: 'Waitlisted', value: 'waitlisted' },
        { label: 'Waitlist Promoted', value: 'waitlist_promoted' },
        { label: 'Booking Canceled', value: 'booking_canceled' },
      ],
    },
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'message',
      type: 'richText',
    },
    {
      name: 'read',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'createdAt',
      type: 'date',
      defaultValue: () => new Date(),
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

// Define the BookingLogs collection
const bookingLogs = {
  slug: 'bookingLogs',
  fields: [
    {
      name: 'booking',
      type: 'relationship',
      relationTo: 'bookings',
    },
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'action',
      type: 'select',
      options: [
        { label: 'Create Request', value: 'create_request' },
        { label: 'Auto Waitlist', value: 'auto_waitlist' },
        { label: 'Auto Confirm', value: 'auto_confirm' },
        { label: 'Promote from Waitlist', value: 'promote_from_waitlist' },
        { label: 'Cancel Confirmed', value: 'cancel_confirmed' },
      ],
    },
    {
      name: 'note',
      type: 'text',
    },
    {
      name: 'createdAt',
      type: 'date',
      defaultValue: () => new Date(),
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

// Payload configuration object
const config = {
  secret: process.env.SECRET_KEY,  // SECRET_KEY from .env
  mongoURL: process.env.MONGO_URI, // MONGO_URI from .env
  collections: [tenants, users, events, bookings, notifications, bookingLogs],
  globals: [],  // Empty globals for now
};

// Initialize Payload CMS
payload.init(config).then(() => {
  console.log('Payload CMS initialized');
}).catch((error) => {
  console.error('Error initializing Payload CMS:', error);
});

// Booking: POST /api/book-event
app.post('/api/book-event', async (req, res) => {
  const { eventId, userId } = req.body;

  const event = await payload.findByID({ collection: 'events', id: eventId });
  const user = await payload.findByID({ collection: 'users', id: userId });

  const confirmedBookingsCount = await payload.find({
    collection: 'bookings',
    where: {
      event: { equals: eventId },
      status: { equals: 'confirmed' },
    },
  });

  const capacityExceeded = confirmedBookingsCount.length >= event.capacity;
  let bookingStatus = capacityExceeded ? 'waitlisted' : 'confirmed';

  const booking = await payload.create({
    collection: 'bookings',
    data: {
      event: eventId,
      user: userId,
      status: bookingStatus,
      tenant: user.tenant,
    },
  });

  await payload.create({
    collection: 'notifications',
    data: {
      user: userId,
      booking: booking.id,
      type: bookingStatus === 'confirmed' ? 'booking_confirmed' : 'waitlisted',
      title: bookingStatus === 'confirmed' ? 'Booking Confirmed' : 'Added to Waitlist',
      message: `You have successfully booked for the event: ${event.title}`,
      tenant: user.tenant,
    },
  });

  await payload.create({
    collection: 'bookingLogs',
    data: {
      booking: booking.id,
      event: eventId,
      user: userId,
      action: bookingStatus === 'confirmed' ? 'auto_confirm' : 'auto_waitlist',
      tenant: user.tenant,
    },
  });

  res.status(200).json({ message: 'Booking created successfully', booking });
});

// Setup basic route
app.get('/', (req, res) => {
  res.send('Hello, Payload!');
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
