-- Audit DB-06: the application roles never read or write Prisma's migration history; only the
-- migration (owner) role does. Default privileges had granted them full DML on it.
REVOKE ALL ON TABLE "_prisma_migrations" FROM shop_app, shop_platform;
