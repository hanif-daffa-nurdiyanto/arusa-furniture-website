type ContactDetails = { email: string; phone: string; address: string; mapEmbedUrl: string };
type ContactSettings = ContactDetails & { version: number };
type ContactMessageInput = { name: string; company: string; email: string; message: string };
type ContactMessage = ContactMessageInput & { id: string; createdAt: string; readAt: string | null };
type ContactInbox = { items: ContactMessage[]; total: number; unread: number; page: number; pageSize: number };

export type { ContactDetails, ContactSettings, ContactMessageInput, ContactMessage, ContactInbox };
