require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const fs = require("fs");
const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
const dbName = url ? decodeURIComponent(url.pathname.slice(1)) : process.env.DB_NAME || "PharmacyDB";
const dbConfig = {
  host: url ? url.hostname : process.env.DB_HOST || "localhost",
  port: Number(url ? url.port || 3306 : process.env.DB_PORT || 3306),
  user: url ? decodeURIComponent(url.username) : process.env.DB_USER || "root",
  password: url ? decodeURIComponent(url.password) : process.env.DB_PASSWORD || "",
  database: dbName,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE || 3),
  connectTimeout: 10000,
  decimalNumbers: true,
  dateStrings: true
};
if (process.env.DB_SSL === "true") {
  dbConfig.ssl = { rejectUnauthorized: true };
  if (process.env.DB_SSL_CA) dbConfig.ssl.ca = process.env.DB_SSL_CA.replace(/\\n/g, "\n");
}
const pool = mysql.createPool(dbConfig);
const missingCloudDbConfig = Boolean(process.env.VERCEL) && !process.env.DATABASE_URL && !process.env.DB_HOST;
function dbUnavailableError() {
  return "Cloud MySQL is not configured yet. Add the database connection in the hosting environment settings.";
}
const staticIndex = path.join(__dirname, "public", "index.html");
app.get("/", (_req, res) => res.sendFile(staticIndex));
app.disable("x-powered-by");
let setupPromise;
async function initDemo() {
  const conn = await pool.getConnection();
  try {
    const [[lock]] = await conn.query("SELECT GET_LOCK('pharmadb_demo_init', 10) AS acquired");
    if (!lock.acquired) throw Error("Database initialization is busy; try again.");
    const [[existing]] = await conn.query("SELECT COUNT(*) AS n FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'");
    if (Number(existing.n) === 0) {
      for (const script of [fs.readFileSync(path.join(__dirname, "sql", "setup.sql"), "utf8"), fs.readFileSync(path.join(__dirname, "sql", "seed.sql"), "utf8")]) {
        const sql = script.replace(/^--.*$/gm, "");
        for (const statement of sql.split(";").map(x => x.trim()).filter(Boolean)) await conn.query(statement);
      }
    }
  } finally {
    try { await conn.query("SELECT RELEASE_LOCK('pharmadb_demo_init')"); } catch {}
    conn.release();
  }
}
app.use("/api", async (req, res, next) => {
  if (["/modules","/queries"].includes(req.path) || req.path.startsWith("/query/")) return next();
  if (missingCloudDbConfig) return res.status(503).json({ok:false, message:dbUnavailableError()});
  if (process.env.DB_AUTO_SETUP !== "true") return next();
  try {
    setupPromise ||= initDemo().catch(err => { setupPromise = null; throw err; });
    await setupPromise; next();
  } catch (err) {
    console.error("MySQL setup failed:", err.code || err.name);
    res.status(503).json({message:"MySQL is unavailable or initial setup failed. Check the database configuration and server logs."});
  }
});

const definitions = {
  pharmaceutical_company: {
    label: "Pharmaceutical Companies",
    shortLabel: "Companies",
    description: "Manage pharmaceutical manufacturers supplying drugs to pharmacies.",
    table: "Pharmaceutical_Company",
    pk: ["Company_Name"],
    columns: ["Company_Name", "Phone_No"],
    fields: [
      { name: "Company_Name", label: "Company name", type: "text", required: true, placeholder: "e.g. Sun Pharma" },
      { name: "Phone_No", label: "Phone number", type: "text", required: true, placeholder: "e.g. 0801234501" }
    ]
  },
  drug: {
    label: "Drugs",
    shortLabel: "Drugs",
    description: "Maintain drug formulas and trade names linked to each manufacturer.",
    table: "Drug",
    pk: ["Company_Name", "Trade_Name"],
    columns: ["Company_Name", "Trade_Name", "Drug_Name", "Formula"],
    fields: [
      { name: "Company_Name", label: "Company name", type: "select", source: "companies", required: true },
      { name: "Trade_Name", label: "Trade name", type: "text", required: true, placeholder: "e.g. Azithro" },
      { name: "Drug_Name", label: "Drug name", type: "text", required: true, placeholder: "e.g. Azithromycin" },
      { name: "Formula", label: "Chemical formula", type: "text", required: true, placeholder: "e.g. C38H72N2O12" }
    ]
  },
  pharmacy: {
    label: "Pharmacies",
    shortLabel: "Pharmacies",
    description: "Manage registered pharmacy branches, locations and contact numbers.",
    table: "Pharmacy",
    pk: ["Pharmacy_Name"],
    columns: ["Pharmacy_Name", "Address", "Phone_No"],
    fields: [
      { name: "Pharmacy_Name", label: "Pharmacy name", type: "text", required: true, placeholder: "e.g. City Pharmacy" },
      { name: "Address", label: "Address / City", type: "text", required: true, placeholder: "e.g. Hubballi" },
      { name: "Phone_No", label: "Phone number", type: "text", required: true, placeholder: "e.g. 0836222101" }
    ]
  },
  doctor: {
    label: "Doctors",
    shortLabel: "Doctors",
    description: "Directory of prescribing physicians, specialties and years of experience.",
    table: "Doctor",
    pk: ["Doctor_ID"],
    columns: ["Doctor_ID", "Doctor_Name", "Specialty", "Years_Experience"],
    fields: [
      { name: "Doctor_ID", label: "Doctor ID", type: "number", required: true, min: 1, step: 1 },
      { name: "Doctor_Name", label: "Doctor name", type: "text", required: true, placeholder: "e.g. Dr Anil Rao" },
      { name: "Specialty", label: "Specialty", type: "text", required: true, placeholder: "e.g. Cardiology" },
      { name: "Years_Experience", label: "Years of experience", type: "number", required: true, min: 0, step: 1 }
    ]
  },
  patient: {
    label: "Patients",
    shortLabel: "Patients",
    description: "Maintain patient profiles used in prescription records.",
    table: "Patient",
    pk: ["Patient_ID"],
    columns: ["Patient_ID", "Patient_Name", "Age", "Address"],
    fields: [
      { name: "Patient_ID", label: "Patient ID", type: "number", required: true, min: 1, step: 1 },
      { name: "Patient_Name", label: "Patient name", type: "text", required: true, placeholder: "e.g. Ravi Kumar" },
      { name: "Age", label: "Age", type: "number", required: true, min: 0, max: 130, step: 1 },
      { name: "Address", label: "Address / City", type: "text", required: true, placeholder: "e.g. Hubballi" }
    ]
  },
  sells: {
    label: "Drug Sales & Prices",
    shortLabel: "Sales & Prices",
    description: "Track which drugs each pharmacy stocks and their retail selling price.",
    table: "Sells",
    pk: ["Pharmacy_Name", "Company_Name", "Trade_Name"],
    columns: ["Pharmacy_Name", "Company_Name", "Trade_Name", "Price"],
    fields: [
      { name: "Pharmacy_Name", label: "Pharmacy name", type: "select", source: "pharmacies", required: true },
      { name: "Drug_Pair", label: "Drug (Company — Trade Name)", type: "drug-select", virtual: true, required: true },
      { name: "Company_Name", label: "Company name", type: "hidden", required: true },
      { name: "Trade_Name", label: "Trade name", type: "hidden", required: true },
      { name: "Price", label: "Price (INR)", type: "number", required: true, min: 0, step: "0.01" }
    ]
  },
  contract: {
    label: "Contracts",
    shortLabel: "Contracts",
    description: "Manage supply agreements, validity dates, terms and supervisors.",
    table: "Contract",
    pk: ["Contract_ID"],
    columns: ["Contract_ID", "Company_Name", "Pharmacy_Name", "Start_Date", "End_Date", "Terms", "Supervisor"],
    fields: [
      { name: "Contract_ID", label: "Contract ID", type: "number", required: true, min: 1, step: 1 },
      { name: "Company_Name", label: "Company name", type: "select", source: "companies", required: true },
      { name: "Pharmacy_Name", label: "Pharmacy name", type: "select", source: "pharmacies", required: true },
      { name: "Start_Date", label: "Start date", type: "date", required: true },
      { name: "End_Date", label: "End date", type: "date", required: true },
      { name: "Terms", label: "Contract terms", type: "text", required: true, placeholder: "e.g. Annual supply" },
      { name: "Supervisor", label: "Supervisor", type: "text", required: true, placeholder: "e.g. Ramesh" }
    ]
  },
  prescription: {
    label: "Prescriptions",
    shortLabel: "Prescriptions",
    description: "Issue and track doctor prescriptions linking patients and drugs.",
    table: "Prescription",
    pk: ["Prescription_ID"],
    columns: ["Prescription_ID", "Doctor_ID", "Patient_ID", "Company_Name", "Trade_Name", "Prescription_Date", "Quantity"],
    fields: [
      { name: "Prescription_ID", label: "Prescription ID", type: "number", required: true, min: 1, step: 1 },
      { name: "Doctor_ID", label: "Doctor", type: "select", source: "doctors", required: true },
      { name: "Patient_ID", label: "Patient", type: "select", source: "patients", required: true },
      { name: "Drug_Pair", label: "Drug (Company — Trade Name)", type: "drug-select", virtual: true, required: true },
      { name: "Company_Name", label: "Company name", type: "hidden", required: true },
      { name: "Trade_Name", label: "Trade name", type: "hidden", required: true },
      { name: "Prescription_Date", label: "Prescription date", type: "date", required: true },
      { name: "Quantity", label: "Quantity", type: "number", required: true, min: 1, step: 1 }
    ]
  }
};

const queryCatalog = [
  {
    id: "join1",
    group: "JOIN",
    category: "Multiple-table JOIN",
    title: "Prescription details with doctor, patient and drug",
    description: "Combines Prescription, Doctor, Patient, Drug and Sells tables with arithmetic cost calculation and compound WHERE filters.",
    sql: `SELECT d.Doctor_Name, p.Patient_Name, g.Trade_Name, pr.Quantity, s.Price, pr.Quantity * s.Price AS Estimated_Cost
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID = d.Doctor_ID
JOIN Patient p ON pr.Patient_ID = p.Patient_ID
JOIN Drug g ON pr.Company_Name = g.Company_Name AND pr.Trade_Name = g.Trade_Name
JOIN Sells s ON s.Company_Name = g.Company_Name AND s.Trade_Name = g.Trade_Name
WHERE pr.Quantity >= 5 AND s.Price < 100;`
  },
  {
    id: "join2",
    group: "JOIN",
    category: "Multiple-table JOIN",
    title: "Drug prices at Hubballi & Dharwad pharmacies (with 10% tax)",
    description: "Uses BETWEEN, LIKE and logical OR operators alongside arithmetic projection across Sells, Pharmacy and Drug.",
    sql: `SELECT ph.Pharmacy_Name, ph.Address, g.Trade_Name, s.Price, ROUND(s.Price * 1.10, 2) AS Price_With_Tax
FROM Sells s
JOIN Pharmacy ph ON s.Pharmacy_Name = ph.Pharmacy_Name
JOIN Drug g ON s.Company_Name = g.Company_Name AND s.Trade_Name = g.Trade_Name
WHERE s.Price BETWEEN 20 AND 100 AND (ph.Address LIKE '%Hubballi%' OR ph.Address LIKE '%Dharwad%');`
  },
  {
    id: "join3",
    group: "JOIN",
    category: "Multiple-table JOIN",
    title: "Contract details and duration in days",
    description: "Computes contract duration using DATEDIFF across Contract, Pharmaceutical_Company and Pharmacy.",
    sql: `SELECT c.Contract_ID, c.Company_Name, c.Pharmacy_Name, DATEDIFF(c.End_Date, c.Start_Date) AS Contract_Days, c.Supervisor
FROM Contract c
JOIN Pharmaceutical_Company pc ON c.Company_Name = pc.Company_Name
JOIN Pharmacy ph ON c.Pharmacy_Name = ph.Pharmacy_Name
WHERE c.End_Date > c.Start_Date;`
  },
  {
    id: "join4",
    group: "JOIN",
    category: "Multiple-table JOIN",
    title: "Doctors and patients with prescription quantities",
    description: "Lists prescriptions exceeding quantity 5 issued by doctors with at least 5 years of experience.",
    sql: `SELECT d.Doctor_Name, p.Patient_Name, pr.Quantity, pr.Quantity * 2 AS Doubled_Quantity
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID = d.Doctor_ID
JOIN Patient p ON pr.Patient_ID = p.Patient_ID
WHERE pr.Quantity > 5 AND d.Years_Experience >= 5;`
  },
  {
    id: "join5",
    group: "JOIN",
    category: "Multiple-table JOIN",
    title: "Products supplied by a company to its contracted pharmacy",
    description: "Composite JOIN matching both Company_Name and Pharmacy_Name between Contract and Sells.",
    sql: `SELECT c.Company_Name, c.Pharmacy_Name, s.Trade_Name, s.Price
FROM Contract c
JOIN Sells s ON s.Company_Name = c.Company_Name AND s.Pharmacy_Name = c.Pharmacy_Name
WHERE s.Price > 30;`
  },
  {
    id: "group1",
    group: "GROUP BY",
    category: "GROUP BY / HAVING / ORDER BY",
    title: "Number of drugs sold by each pharmacy",
    description: "Aggregates stocked drug counts per pharmacy using COUNT(*), HAVING and descending ORDER BY.",
    sql: `SELECT Pharmacy_Name, COUNT(*) AS Drug_Count
FROM Sells
GROUP BY Pharmacy_Name
HAVING COUNT(*) >= 1
ORDER BY Drug_Count DESC;`
  },
  {
    id: "group2",
    group: "GROUP BY",
    category: "GROUP BY / HAVING / ORDER BY",
    title: "Total price by pharmacy",
    description: "Sums retail drug prices per pharmacy and filters totals above ₹50.",
    sql: `SELECT Pharmacy_Name, SUM(Price) AS Total_Price
FROM Sells
GROUP BY Pharmacy_Name
HAVING SUM(Price) > 50
ORDER BY Total_Price DESC;`
  },
  {
    id: "group3",
    group: "GROUP BY",
    category: "GROUP BY / HAVING / ORDER BY",
    title: "Average experience by specialty",
    description: "Groups doctors by specialty and shows specialties with average experience above 5 years.",
    sql: `SELECT Specialty, ROUND(AVG(Years_Experience), 2) AS Avg_Experience
FROM Doctor
GROUP BY Specialty
HAVING AVG(Years_Experience) > 5
ORDER BY Avg_Experience DESC;`
  },
  {
    id: "group4",
    group: "GROUP BY",
    category: "GROUP BY / HAVING / ORDER BY",
    title: "Total prescribed quantity for each drug",
    description: "Groups prescriptions by composite key (Company_Name, Trade_Name) using SUM(Quantity).",
    sql: `SELECT Company_Name, Trade_Name, SUM(Quantity) AS Total_Quantity
FROM Prescription
GROUP BY Company_Name, Trade_Name
HAVING SUM(Quantity) >= 5
ORDER BY Total_Quantity DESC;`
  },
  {
    id: "group5",
    group: "GROUP BY",
    category: "GROUP BY / HAVING / ORDER BY",
    title: "Maximum price by pharmacy",
    description: "Uses MAX(Price) with GROUP BY and HAVING to locate premium drug pricing per pharmacy.",
    sql: `SELECT Pharmacy_Name, MAX(Price) AS Maximum_Price
FROM Sells
GROUP BY Pharmacy_Name
HAVING MAX(Price) > 50
ORDER BY Maximum_Price DESC;`
  },
  {
    id: "sub1",
    group: "Subquery",
    category: "Single-row subquery",
    title: "Drugs priced above average",
    description: "Scalar subquery comparing each drug's price against the overall AVG(Price).",
    sql: `SELECT Pharmacy_Name, Trade_Name, Price
FROM Sells
WHERE Price > (SELECT AVG(Price) FROM Sells)
ORDER BY Price DESC;`
  },
  {
    id: "sub2",
    group: "Subquery",
    category: "Single-row subquery",
    title: "Doctor(s) with highest experience",
    description: "Finds the most experienced doctor(s) using a MAX() single-row subquery.",
    sql: `SELECT Doctor_ID, Doctor_Name, Specialty, Years_Experience
FROM Doctor
WHERE Years_Experience = (SELECT MAX(Years_Experience) FROM Doctor);`
  },
  {
    id: "sub3",
    group: "Subquery",
    category: "Multiple-row subquery",
    title: "Patients who have received prescriptions",
    description: "Uses IN with a multi-row subquery against the Prescription table.",
    sql: `SELECT Patient_ID, Patient_Name, Address
FROM Patient
WHERE Patient_ID IN (SELECT Patient_ID FROM Prescription);`
  },
  {
    id: "sub4",
    group: "Subquery",
    category: "Multiple-row subquery",
    title: "Drugs sold in Hubballi",
    description: "Row-constructor IN subquery matching composite key (Company_Name, Trade_Name).",
    sql: `SELECT Company_Name, Trade_Name, Drug_Name
FROM Drug
WHERE (Company_Name, Trade_Name) IN (
  SELECT s.Company_Name, s.Trade_Name
  FROM Sells s
  JOIN Pharmacy ph ON s.Pharmacy_Name = ph.Pharmacy_Name
  WHERE ph.Address LIKE '%Hubballi%'
);`
  },
  {
    id: "sub5",
    group: "Subquery",
    category: "Correlated subquery",
    title: "Doctors with more than one prescription",
    description: "Correlated subquery evaluated per doctor row to count issued prescriptions.",
    sql: `SELECT d.Doctor_ID, d.Doctor_Name, d.Specialty
FROM Doctor d
WHERE (SELECT COUNT(*) FROM Prescription pr WHERE pr.Doctor_ID = d.Doctor_ID) > 1;`
  },
  {
    id: "exists1",
    group: "EXISTS",
    category: "EXISTS",
    title: "Doctors who issued at least one prescription",
    description: "Uses EXISTS to verify at least one matching Prescription record per doctor.",
    sql: `SELECT d.Doctor_ID, d.Doctor_Name, d.Specialty
FROM Doctor d
WHERE EXISTS (SELECT 1 FROM Prescription pr WHERE pr.Doctor_ID = d.Doctor_ID);`
  },
  {
    id: "exists2",
    group: "EXISTS",
    category: "NOT EXISTS",
    title: "Patients without prescriptions",
    description: "Uses NOT EXISTS to detect patients who have no prescription records yet.",
    sql: `SELECT p.Patient_ID, p.Patient_Name, p.Age, p.Address
FROM Patient p
WHERE NOT EXISTS (SELECT 1 FROM Prescription pr WHERE pr.Patient_ID = p.Patient_ID);`
  },
  {
    id: "view1",
    group: "Views",
    category: "Simple View",
    title: "Pharmacy contact view",
    description: "Creates or replaces a single-table view and returns its live rows.",
    previewSql: "SELECT * FROM Pharmacy_Contact_View ORDER BY Pharmacy_Name;",
    sql: `CREATE OR REPLACE VIEW Pharmacy_Contact_View AS
SELECT Pharmacy_Name, Address, Phone_No FROM Pharmacy;`
  },
  {
    id: "view2",
    group: "Views",
    category: "Complex View",
    title: "Prescription detail view",
    description: "Creates or replaces a multi-table joined view and returns its live rows.",
    previewSql: "SELECT * FROM Prescription_Detail_View ORDER BY Prescription_Date DESC, Prescription_ID DESC;",
    sql: `CREATE OR REPLACE VIEW Prescription_Detail_View AS
SELECT pr.Prescription_ID, d.Doctor_Name, p.Patient_Name, g.Trade_Name,
       pr.Prescription_Date, pr.Quantity
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID = d.Doctor_ID
JOIN Patient p ON pr.Patient_ID = p.Patient_ID
JOIN Drug g ON pr.Company_Name = g.Company_Name AND pr.Trade_Name = g.Trade_Name;`
  }
];

const viewCatalog = {
  pharmacy: {
    name: "Pharmacy_Contact_View",
    title: "Pharmacy Contact View",
    type: "Simple View",
    description: "Contact directory derived from the Pharmacy table.",
    sql: "SELECT Pharmacy_Name, Address, Phone_No FROM Pharmacy_Contact_View ORDER BY Pharmacy_Name;"
  },
  prescription: {
    name: "Prescription_Detail_View",
    title: "Prescription Detail View",
    type: "Complex View",
    description: "Joined overview combining Prescription, Doctor, Patient and Drug.",
    sql: "SELECT * FROM Prescription_Detail_View ORDER BY Prescription_Date DESC, Prescription_ID DESC;"
  }
};

function friendlyDbError(err) {
  switch (err?.code) {
    case "ER_DUP_ENTRY":
      return { status: 409, message: "A record with this primary key already exists. Please choose a unique key value." };
    case "ER_ROW_IS_REFERENCED_2":
    case "ER_ROW_IS_REFERENCED":
      return { status: 409, message: "Cannot delete this record because other tables reference it (foreign-key protection)." };
    case "ER_NO_REFERENCED_ROW_2":
    case "ER_NO_REFERENCED_ROW":
      return { status: 400, message: "Referenced parent record does not exist. Select a valid value from the dropdown." };
    case "ER_CHECK_CONSTRAINT_VIOLATED":
      return { status: 400, message: "A table CHECK constraint was violated (e.g. negative number, quantity <= 0, or end date before start date)." };
    case "ER_DATA_TOO_LONG":
      return { status: 400, message: "One of the entered values exceeds the column's maximum length." };
    case "ER_BAD_NULL_ERROR":
      return { status: 400, message: "All required fields must be provided." };
    case "ER_TRUNCATED_WRONG_VALUE":
    case "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD":
      return { status: 400, message: "Invalid format for one of the fields (check numbers and dates)." };
    default:
      return { status: 503, message: "Database operation failed. Verify the MySQL connection and required schema." };
  }
}

function csvCell(value) {
  const safe = value === null || value === undefined ? "" : String(value);
  const s = /^[=+@-]/.test(safe) ? "'" + safe : safe;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

app.get("/api/health", async (_req, res) => {
  if (missingCloudDbConfig) {
    return res.status(503).json({ ok: false, configured: false, message: dbUnavailableError() });
  }
  try {
    const [r] = await pool.query("SELECT DATABASE() AS db, VERSION() AS version, 1 AS connected");
    res.json({ ok: true, ...r[0] });
  } catch (e) {
    res.status(500).json({ ok: false, message: friendlyDbError(e).message });
  }
});

app.get("/api/modules", (_req, res) => {
  res.json(
    Object.entries(definitions).map(([key, v]) => ({
      key,
      label: v.label,
      shortLabel: v.shortLabel,
      description: v.description,
      table: v.table,
      columns: v.columns,
      fields: v.fields,
      pk: v.pk
    }))
  );
});

app.get("/api/options", async (_req, res) => {
  try {
    const [[companies], [pharmacies], [doctors], [patients], [drugs]] = await Promise.all([
      pool.query("SELECT Company_Name AS value, Company_Name AS label FROM Pharmaceutical_Company ORDER BY Company_Name"),
      pool.query("SELECT Pharmacy_Name AS value, CONCAT(Pharmacy_Name, ' — ', Address) AS label FROM Pharmacy ORDER BY Pharmacy_Name"),
      pool.query("SELECT Doctor_ID AS value, CONCAT('#', Doctor_ID, ' · ', Doctor_Name, ' (', Specialty, ')') AS label FROM Doctor ORDER BY Doctor_ID"),
      pool.query("SELECT Patient_ID AS value, CONCAT('#', Patient_ID, ' · ', Patient_Name, ' (', Address, ')') AS label FROM Patient ORDER BY Patient_ID"),
      pool.query("SELECT Company_Name, Trade_Name, Drug_Name FROM Drug ORDER BY Company_Name, Trade_Name")
    ]);
    res.json({
      companies,
      pharmacies,
      doctors,
      patients,
      drugs: drugs.map((d) => ({
        value: `${d.Company_Name}|||${d.Trade_Name}`,
        company: d.Company_Name,
        trade: d.Trade_Name,
        label: `${d.Trade_Name} (${d.Drug_Name}) — ${d.Company_Name}`
      }))
    });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.get("/api/dashboard", async (_req, res) => {
  try {
    const countPromises = Object.entries(definitions).map(async ([key, d]) => {
      const [r] = await pool.query(`SELECT COUNT(*) AS total FROM \`${d.table}\``);
      return [key, Number(r[0].total)];
    });
    const countEntries = await Promise.all(countPromises);
    const counts = Object.fromEntries(countEntries);

    const [[recent], [pharmacyStats], [topDrugs], [activeContracts], [summaryRows]] = await Promise.all([
      pool.query(`
        SELECT pr.Prescription_ID, d.Doctor_Name, p.Patient_Name, pr.Company_Name, pr.Trade_Name,
               pr.Quantity, pr.Prescription_Date,
               (SELECT MIN(s.Price) FROM Sells s WHERE s.Company_Name = pr.Company_Name AND s.Trade_Name = pr.Trade_Name) AS Unit_Price
        FROM Prescription pr
        JOIN Doctor d ON pr.Doctor_ID = d.Doctor_ID
        JOIN Patient p ON pr.Patient_ID = p.Patient_ID
        ORDER BY pr.Prescription_Date DESC, pr.Prescription_ID DESC
        LIMIT 8
      `),
      pool.query(`
        SELECT ph.Pharmacy_Name, ph.Address, COUNT(s.Trade_Name) AS Drug_Count,
               COALESCE(ROUND(AVG(s.Price), 2), 0) AS Avg_Price,
               COALESCE(SUM(s.Price), 0) AS Total_Value
        FROM Pharmacy ph
        LEFT JOIN Sells s ON ph.Pharmacy_Name = s.Pharmacy_Name
        GROUP BY ph.Pharmacy_Name, ph.Address
        ORDER BY Total_Value DESC, Drug_Count DESC, ph.Pharmacy_Name
        LIMIT 8
      `),
      pool.query(`
        SELECT Trade_Name, Company_Name, SUM(Quantity) AS Total_Quantity, COUNT(*) AS Rx_Count
        FROM Prescription
        GROUP BY Company_Name, Trade_Name
        ORDER BY Total_Quantity DESC, Trade_Name
        LIMIT 6
      `),
      pool.query(`
        SELECT Contract_ID, Company_Name, Pharmacy_Name, Start_Date, End_Date, Supervisor, Terms,
               DATEDIFF(End_Date, CURDATE()) AS Days_Remaining
        FROM Contract
        ORDER BY End_Date ASC, Contract_ID ASC
        LIMIT 6
      `),
      pool.query(`
        SELECT
          (SELECT COALESCE(ROUND(AVG(Price), 2), 0) FROM Sells) AS avg_price,
          (SELECT COALESCE(SUM(Quantity), 0) FROM Prescription) AS total_units,
          (SELECT COUNT(*) FROM Contract WHERE Start_Date <= CURDATE() AND End_Date >= CURDATE()) AS active_contracts,
          (SELECT COUNT(DISTINCT Specialty) FROM Doctor) AS specialties
      `)
    ]);

    res.json({
      counts,
      summary: summaryRows[0],
      recent,
      pharmacyStats,
      topDrugs,
      activeContracts
    });
  } catch (e) {
    res.status(500).json({ message: friendlyDbError(e).message });
  }
});

app.get("/api/data/:module", async (req, res) => {
  const d = definitions[req.params.module];
  if (!d) return res.status(404).json({ message: "Unknown module" });
  try {
    const orderBy = d.pk.map((c) => `\`${c}\``).join(", ");
    const [rows] = await pool.query(`SELECT * FROM \`${d.table}\` ORDER BY ${orderBy} LIMIT 1000`);
    res.json({ rows, definition: d });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.get("/api/data/:module/export", async (req, res) => {
  const d = definitions[req.params.module];
  if (!d) return res.status(404).json({ message: "Unknown module" });
  try {
    const orderBy = d.pk.map((c) => `\`${c}\``).join(", ");
    const [rows] = await pool.query(`SELECT * FROM \`${d.table}\` ORDER BY ${orderBy} LIMIT 5000`);
    const header = d.columns.map(csvCell).join(",");
    const body = rows.map((row) => d.columns.map((c) => csvCell(row[c])).join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${d.table}.csv"`);
    res.send(`${header}\n${body}`);
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.post("/api/data/:module", async (req, res) => {
  const d = definitions[req.params.module];
  if (!d) return res.status(404).json({ message: "Unknown module" });
  const values = req.body || {};
  const cols = d.columns.filter((c) => values[c] !== undefined && String(values[c]).trim() !== "");
  if (!cols.length) return res.status(400).json({ message: "Enter at least one value." });
  const missingPk = d.fields.filter((f) => f.required && !f.virtual).map(f => f.name).filter((c) => !cols.includes(c));
  if (missingPk.length) {
    return res.status(400).json({ message: `Missing required field(s): ${missingPk.join(", ")}` });
  }
  try {
    const sql = `INSERT INTO \`${d.table}\` (${cols.map((c) => `\`${c}\``).join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
    const [r] = await pool.execute(sql, cols.map((c) => values[c]));
    res.status(201).json({ ok: true, insertId: r.insertId });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.put("/api/data/:module", async (req, res) => {
  const d = definitions[req.params.module];
  if (!d) return res.status(404).json({ message: "Unknown module" });
  const { key, values } = req.body || {};
  if (!key || !values) return res.status(400).json({ message: "Key and values are required." });
  const cols = d.columns.filter((c) => !d.pk.includes(c) && values[c] !== undefined);
  if (!cols.length) return res.status(400).json({ message: "No editable values supplied." });
  try {
    const where = d.pk.map((c) => `\`${c}\` = ?`).join(" AND ");
    const params = [...cols.map((c) => values[c]), ...d.pk.map((c) => key[c])];
    const [r] = await pool.execute(
      `UPDATE \`${d.table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(", ")} WHERE ${where}`,
      params
    );
    if (!r.affectedRows) return res.status(404).json({ message: "Record not found." });
    res.json({ ok: true, affectedRows: r.affectedRows });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.delete("/api/data/:module", async (req, res) => {
  const d = definitions[req.params.module];
  if (!d) return res.status(404).json({ message: "Unknown module" });
  const key = req.body || {};
  if (!d.pk.every((c) => key[c] !== undefined && key[c] !== "")) {
    return res.status(400).json({ message: "All primary key values are required." });
  }
  try {
    const where = d.pk.map((c) => `\`${c}\` = ?`).join(" AND ");
    const [r] = await pool.execute(`DELETE FROM \`${d.table}\` WHERE ${where}`, d.pk.map((c) => key[c]));
    if (!r.affectedRows) return res.status(404).json({ message: "Record not found." });
    res.json({ ok: true, affectedRows: r.affectedRows });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.get("/api/queries", (_req, res) => {
  res.json(queryCatalog.map(({ id, group, category, title, description }) => ({ id, group, category, title, description })));
});

app.get("/api/query/:id", (req, res) => {
  const q = queryCatalog.find((x) => x.id === req.params.id);
  if (!q) return res.status(404).json({ message: "Unknown query" });
  res.json({
    id: q.id,
    group: q.group,
    category: q.category,
    title: q.title,
    description: q.description,
    sql: q.sql
  });
});

app.post("/api/queries/:id/run", async (req, res) => {
  const q = queryCatalog.find((x) => x.id === req.params.id);
  if (!q) return res.status(404).json({ message: "Unknown query" });
  const started = Date.now();
  try {
    const [result] = await pool.query(q.sql);
    let rows = Array.isArray(result) ? result : [];
    let message = Array.isArray(result) ? `${rows.length} row(s) returned` : "Statement executed successfully";

    if (q.previewSql) {
      const [previewRows] = await pool.query(q.previewSql);
      rows = Array.isArray(previewRows) ? previewRows : [];
      message = `View created/updated · showing ${rows.length} row(s)`;
    }

    res.json({
      title: q.title,
      category: q.category,
      description: q.description,
      sql: q.sql,
      rows,
      elapsedMs: Date.now() - started,
      message
    });
  } catch (e) {
    res.status(400).json({ message: friendlyDbError(e).message, sql: q.sql });
  }
});

app.get("/api/views", async (_req, res) => {
  try {
    const entries = await Promise.all(
      Object.entries(viewCatalog).map(async ([key, v]) => {
        const [[cnt]] = await pool.query(`SELECT COUNT(*) AS total FROM \`${v.name}\``);
        return { key, ...v, count: Number(cnt.total) };
      })
    );
    res.json(entries);
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.get("/api/views/:name", async (req, res) => {
  const v = viewCatalog[req.params.name];
  if (!v) return res.status(404).json({ message: "Unknown view" });
  try {
    const [rows] = await pool.query(v.sql);
    res.json({ ...v, rows });
  } catch (e) {
    const { status, message } = friendlyDbError(e);
    res.status(status).json({ message });
  }
});

app.get("/api/schema", async (_req, res) => {
  try {
    const [columns] = await pool.query(
      `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, ORDINAL_POSITION
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ?
       ORDER BY TABLE_NAME, ORDINAL_POSITION`,
      [dbName]
    );
    const [fks] = await pool.query(
      `SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
       FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL
       ORDER BY TABLE_NAME, ORDINAL_POSITION`,
      [dbName]
    );
    const tables = await Promise.all(
      Object.entries(definitions).map(async ([moduleKey, def]) => {
        const [[cnt]] = await pool.query(`SELECT COUNT(*) AS total FROM \`${def.table}\``);
        const tblCols = columns
          .filter((c) => c.TABLE_NAME.toLowerCase() === def.table.toLowerCase())
          .map((c) => ({
            name: c.COLUMN_NAME,
            type: c.COLUMN_TYPE,
            nullable: c.IS_NULLABLE === "YES",
            isPk: c.COLUMN_KEY === "PRI",
            fk: fks.find(
              (fk) =>
                fk.TABLE_NAME.toLowerCase() === def.table.toLowerCase() &&
                fk.COLUMN_NAME.toLowerCase() === c.COLUMN_NAME.toLowerCase()
            ) || null
          }));
        return {
          moduleKey,
          name: def.table,
          label: def.label,
          count: Number(cnt.total),
          pk: def.pk,
          columns: tblCols
        };
      })
    );
    res.json({ database: dbName, tables, relationships: fks });
  } catch (e) {
    res.status(500).json({ message: friendlyDbError(e).message });
  }
});

app.use("/api/*", (_req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error" });
});

const port = Number(process.env.PORT || 3000);
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Pharmacy DBMS running at http://localhost:${port}`);
  });
}

module.exports = app;
