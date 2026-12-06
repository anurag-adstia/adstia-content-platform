/** Every BullMQ queue name lives here so producers and processors can't drift. */
export const QUEUES = {
  system: 'system',
  scheduledPublish: 'scheduled-publish',
  maintenance: 'maintenance',
} as const;
