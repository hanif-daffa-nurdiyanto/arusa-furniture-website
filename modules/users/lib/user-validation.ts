import { RequestError } from "@/shared/lib/request-error";
import type { NewUserInput } from "../types";

const parseNewUser = (value: Record<string, unknown>): NewUserInput => {
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const email = typeof value.email === "string" ? value.email.trim().toLowerCase() : "";
  const password = typeof value.password === "string" ? value.password : "";
  const fields: Record<string, string> = {};
  if (!name || name.length > 100) fields.name = "Nama wajib diisi, maksimal 100 karakter.";
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254) fields.email = "Masukkan email yang valid.";
  if (password.length < 8 || password.length > 128) fields.password = "Password harus berisi 8–128 karakter.";
  if (value.role !== "ADMIN" && value.role !== "EDITOR") fields.role = "Peran tidak valid.";
  if (Object.keys(fields).length > 0) throw new RequestError("Periksa data pengguna.", 422, fields);
  return { name, email, password, role: value.role as NewUserInput["role"] };
};

export { parseNewUser };
