# Pharmacy Database Management System (DBA Lab)

A Node.js + Express + MySQL website for the Pharmacy Database structured enquiry.

## Features
- Dashboard with live counts and recent prescriptions
- CRUD pages for companies, drugs, pharmacies, doctors, patients, sales/prices, contracts and prescriptions
- SQL Lab with prepared JOIN, GROUP BY/HAVING/ORDER BY, subquery, EXISTS/NOT EXISTS and view demonstrations
- MySQL foreign-key constraints and sample data (10 records in each table)

## Requirements
- Node.js 18+
- MySQL Server 8.x
- npm

## Setup
1. Open MySQL Workbench or MySQL command line.
2. Run `sql/setup.sql`. It creates `PharmacyDB`, its eight tables, sample records and two views.
3. Copy `.env.example` to `.env`.
4. Set your MySQL username and password in `.env`.
5. Open a terminal in this project folder and run:
   ```bash
   npm install
   npm start
   ```
6. Open `http://localhost:3000`.

## Windows quick start
```bat
copy .env.example .env
notepad .env
npm install
npm start
```
Edit `.env` and enter your actual MySQL password before starting the server.

## Important
- The app does not create or change a pre-existing database automatically. Review `sql/setup.sql` before running it. It uses `CREATE TABLE IF NOT EXISTS` and `INSERT IGNORE`.
- The sample rows are demonstration data, not real patient information.
- Delete operations can be rejected by MySQL when another table references the record. This is expected foreign-key protection.
- The SQL Lab runs only the fixed, predefined queries included in the application. It does not accept arbitrary SQL from the browser.
- This is a local educational project, not a production medical system. It has no authentication or patient-data security controls.
