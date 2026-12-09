-- Stores can publish a cookie policy at /policies/cookies.
ALTER TYPE "PolicyKind" ADD VALUE IF NOT EXISTS 'COOKIES';
