type CmsUser = { id: string; name: string; email: string; role: "ADMIN" | "EDITOR"; isActive: boolean; createdAt: string; protected: boolean };
type UserList = { items: CmsUser[]; total: number; page: number; pageSize: number };
type NewUserInput = { name: string; email: string; password: string; role: "ADMIN" | "EDITOR" };

export type { CmsUser, UserList, NewUserInput };
