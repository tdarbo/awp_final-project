import bcrypt from 'bcrypt';

export const SALT_ROUNDS = 10;
export const MIN_PASSWORD_LENGTH = 6;

export const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);
