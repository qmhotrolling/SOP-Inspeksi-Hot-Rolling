import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const customImages = pgTable('custom_images', {
  id: serial('id').primaryKey(),
  defectCode: text('defect_code').notNull().unique(),
  imageData: text('image_data').notNull(),
  userId: integer('user_id').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  customImages: many(customImages),
}));

export const customImagesRelations = relations(customImages, ({ one }) => ({
  uploader: one(users, {
    fields: [customImages.userId],
    references: [users.id],
  }),
}));
