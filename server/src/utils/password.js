import bcrypt from 'bcryptjs';

export const hashPassword = (plain) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain, hashed) => bcrypt.compare(plain, hashed);
