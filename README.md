# PharmaDB — Pharmacy Database Management System
A real MySQL 8 + Node.js + Express educational database application, with a responsive HTML/CSS/JavaScript frontend.

## Features
- Live dashboard and all eight table counts.
- Full CRUD and CSV export for Pharmaceutical Companies, Drugs, Pharmacies, Doctors, Patients, Drug Sales & Prices, Contracts, and Prescriptions.
- 19 predefined SQL queries (JOINs, GROUP BY/HAVING, subqueries, EXISTS and views), real MySQL execution and result export.
- Two SQL views and live schema/foreign-key explorer.
- MySQL primary keys, foreign keys and checks, with parameterized CRUD requests.

## Local setup (Windows / MySQL Workbench)
1. Create an empty database in Workbench: `CREATE DATABASE PharmacyDB;` then `USE PharmacyDB;`.
2. Open and execute `sql/setup.sql`, then `sql/seed.sql` in the selected database. All data are fictional demo records.
3. Copy `.env.example` to `.env` and enter your local MySQL password. Do not share or commit .env.
4. Run `npm ci` then `npm start`.
5. Open http://localhost:3000 and ensure the sidebar reports MySQL connected.

## Online deployment
Localhost will never work as a cloud database hostname. Create a new, empty *real MySQL* database hosted online, or deploy the app beside MySQL using a private network. Railway supports MySQL. The database should contain fictional data only.

For Vercel: import the project as Express or deploy via Vercel CLI. In the Vercel project Environment Variables configure `DATABASE_URL` (the provider's externally reachable MySQL URL), or the individual DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME settings. Use TLS as supported by your hosting provider; enable DB_SSL=true and configure DB_SSL_CA if their server certificate requires a private CA. Use a dedicated lab database and limited database credentials. Never put a password into frontend code or the repository.

For a fresh and empty dedicated database, set DB_AUTO_SETUP=true temporarily to automatically create the tables, views and fictional demonstration records on first database request. Then remove DB_AUTO_SETUP and redeploy. For an existing database, run setup.sql and seed.sql manually only if you intend to add the demo schema and data; avoid real patient records.

Verify the public production URL, then open its `/api/health` endpoint to confirm the real database and MySQL version. Test add/edit/delete in an unused demo table, run a predefined SQL query and inspect schema. Submit the production website URL only after these tests pass.

## Important
This public lab demonstration does not include production user authentication or access controls. Anybody who receives the URL can access and edit its sample records. Do not store real patient data or use it for healthcare operations. Restrict the deployment if necessary.
