import dotenv from 'dotenv';
import { buildConfig } from 'payload/config';

dotenv.config();

const Tenants = {
  slug: 'tenants',
  fields: [
    { name: 'name', type: 'text', required: true },
  ],
};

const Users = {
  slug: 'users',
  // 👇 THIS enables admin login and fixes your /admin problem
  auth: true, // email + password are handled by Payload
  admin: {
    useAsTitle: 'email',
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Attendee', value: 'attendee' },
        { label: 'Organizer', value: 'organizer' },
        { label: 'Admin', value: 'admin' },
      ],
      defaultValue: 'attendee',
    },
    {
      name: 'tenant',
      type: 'relationship',
      relationTo: 'tenants',
    },
  ],
};

const Events = {
  slug: 'events',
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'description', type: 'richText' },
    { name: 'date', type: 'date', required: true },
    { name: 'capacity', type: 'number', required: true },
    { name: 'organizer', type: 'relationship', relationTo: 'users' },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants' },
  ],
};

const Bookings = {
  slug: 'bookings',
  fields: [
    { name: 'event', type: 'relationship', relationTo: 'events', required: true },
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Waitlisted', value: 'waitlisted' },
        { label: 'Canceled', value: 'canceled' },
      ],
      defaultValue: 'confirmed',
    },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants' },
  ],
};

const Notifications = {
  slug: 'notifications',
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'booking', type: 'relationship', relationTo: 'bookings' },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Booking Confirmed', value: 'booking_confirmed' },
        { label: 'Waitlisted', value: 'waitlisted' },
        { label: 'Waitlist Promoted', value: 'waitlist_promoted' },
        { label: 'Booking Canceled', value: 'booking_canceled' },
      ],
      required: true,
    },
    { name: 'title', type: 'text' },
    { name: 'message', type: 'textarea' },
    { name: 'read', type: 'checkbox', defaultValue: false },
    { name: 'tenant', type: 'relationship', relationTo: 'tenants' },
  ],
};

const BookingLogs = {
  slug: 'bookingLogs',
  fields: [
    { name: 'booking', type: 'relationship', relationTo: 'bookings' },
    { name: 'event', type: 'relationship', relationTo: 'events' },
    { name: 'user', type: 'relationship', relationTo: 'users' },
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
      required: true,
    },
    { name: 'note', type: 'text' },
  ],
};

export default buildConfig({
  serverURL: process.env.SERVER_URL,
  secret: process.env.PAYLOAD_SECRET,
  db: {
    connectionString: process.env.MONGO_URL,
  },
  admin: {
    // admin UI lives at /admin by default
  },
  collections: [Tenants, Users, Events, Bookings, Notifications, BookingLogs],
});
