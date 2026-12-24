require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "PharmacyDB",
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true
});

const definitions = {
  pharmaceutical_company: {
    label: "Pharmaceutical Companies",
    table: "Pharmaceutical_Company",
    pk: ["Company_Name"],
    columns: ["Company_Name","Phone_No"],
    fields: [
      ["Company_Name","Company name","text"],["Phone_No","Phone number","text"]
    ]
  },
  drug: {
    label: "Drugs", table: "Drug", pk: ["Company_Name","Trade_Name"],
    columns: ["Company_Name","Trade_Name","Drug_Name","Formula"],
    fields: [
      ["Company_Name","Company name","text"],["Trade_Name","Trade name","text"],
      ["Drug_Name","Drug name","text"],["Formula","Formula","text"]
    ]
  },
  pharmacy: {
    label: "Pharmacies", table: "Pharmacy", pk: ["Pharmacy_Name"],
    columns: ["Pharmacy_Name","Address","Phone_No"],
    fields: [["Pharmacy_Name","Pharmacy name","text"],["Address","Address","text"],["Phone_No","Phone number","text"]]
  },
  doctor: {
    label: "Doctors", table: "Doctor", pk: ["Doctor_ID"],
    columns: ["Doctor_ID","Doctor_Name","Specialty","Years_Experience"],
    fields: [["Doctor_ID","Doctor ID","number"],["Doctor_Name","Doctor name","text"],["Specialty","Specialty","text"],["Years_Experience","Years of experience","number"]]
  },
  patient: {
    label: "Patients", table: "Patient", pk: ["Patient_ID"],
    columns: ["Patient_ID","Patient_Name","Age","Address"],
    fields: [["Patient_ID","Patient ID","number"],["Patient_Name","Patient name","text"],["Age","Age","number"],["Address","Address","text"]]
  },
  sells: {
    label: "Drug Sales & Prices", table: "Sells", pk: ["Pharmacy_Name","Company_Name","Trade_Name"],
    columns: ["Pharmacy_Name","Company_Name","Trade_Name","Price"],
    fields: [["Pharmacy_Name","Pharmacy name","text"],["Company_Name","Company name","text"],["Trade_Name","Trade name","text"],["Price","Price","number"]]
  },
  contract: {
    label: "Contracts", table: "Contract", pk: ["Contract_ID"],
    columns: ["Contract_ID","Company_Name","Pharmacy_Name","Start_Date","End_Date","Terms","Supervisor"],
    fields: [
      ["Contract_ID","Contract ID","number"],["Company_Name","Company name","text"],
      ["Pharmacy_Name","Pharmacy name","text"],["Start_Date","Start date","date"],
      ["End_Date","End date","date"],["Terms","Terms","text"],["Supervisor","Supervisor","text"]
    ]
  },
  prescription: {
    label: "Prescriptions", table: "Prescription", pk: ["Prescription_ID"],
    columns: ["Prescription_ID","Doctor_ID","Patient_ID","Company_Name","Trade_Name","Prescription_Date","Quantity"],
    fields: [
      ["Prescription_ID","Prescription ID","number"],["Doctor_ID","Doctor ID","number"],
      ["Patient_ID","Patient ID","number"],["Company_Name","Company name","text"],
      ["Trade_Name","Trade name","text"],["Prescription_Date","Prescription date","date"],
      ["Quantity","Quantity","number"]
    ]
  }
};

const queryCatalog = [
  {id:"join1", category:"Multiple-table JOIN", title:"Prescription details with doctor, patient and drug", sql:`SELECT d.Doctor_Name, p.Patient_Name, g.Trade_Name, pr.Quantity, s.Price, pr.Quantity * s.Price AS Estimated_Cost
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID
JOIN Patient p ON pr.Patient_ID=p.Patient_ID
JOIN Drug g ON pr.Company_Name=g.Company_Name AND pr.Trade_Name=g.Trade_Name
JOIN Sells s ON s.Company_Name=g.Company_Name AND s.Trade_Name=g.Trade_Name
WHERE pr.Quantity >= 5 AND s.Price < 100;`},
  {id:"join2", category:"Multiple-table JOIN", title:"Drug prices at pharmacies with arithmetic and logical operators", sql:`SELECT ph.Pharmacy_Name, g.Trade_Name, s.Price, s.Price * 1.10 AS Price_With_Tax
FROM Sells s JOIN Pharmacy ph ON s.Pharmacy_Name=ph.Pharmacy_Name
JOIN Drug g ON s.Company_Name=g.Company_Name AND s.Trade_Name=g.Trade_Name
WHERE s.Price BETWEEN 20 AND 100 AND (ph.Address LIKE '%Hubballi%' OR ph.Address LIKE '%Dharwad%');`},
  {id:"join3", category:"Multiple-table JOIN", title:"Contract details and duration", sql:`SELECT c.Contract_ID, c.Company_Name, c.Pharmacy_Name, DATEDIFF(c.End_Date,c.Start_Date) AS Contract_Days, c.Supervisor
FROM Contract c
JOIN Pharmaceutical_Company pc ON c.Company_Name=pc.Company_Name
JOIN Pharmacy ph ON c.Pharmacy_Name=ph.Pharmacy_Name
WHERE c.End_Date > c.Start_Date;`},
  {id:"join4", category:"Multiple-table JOIN", title:"Doctors and patients with prescription quantities", sql:`SELECT d.Doctor_Name, p.Patient_Name, pr.Quantity, pr.Quantity*2 AS Doubled_Quantity
FROM Prescription pr JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID
JOIN Patient p ON pr.Patient_ID=p.Patient_ID
WHERE pr.Quantity > 5 AND d.Years_Experience >= 5;`},
  {id:"join5", category:"Multiple-table JOIN", title:"Products supplied by a company to its contracted pharmacy", sql:`SELECT c.Company_Name, c.Pharmacy_Name, s.Trade_Name, s.Price
FROM Contract c JOIN Sells s ON s.Company_Name=c.Company_Name AND s.Pharmacy_Name=c.Pharmacy_Name
WHERE s.Price > 30;`},
  {id:"group1", category:"GROUP BY / HAVING / ORDER BY", title:"Number of drugs sold by each pharmacy", sql:`SELECT Pharmacy_Name, COUNT(*) AS Drug_Count FROM Sells GROUP BY Pharmacy_Name HAVING COUNT(*)>=1 ORDER BY Drug_Count DESC;`},
  {id:"group2", category:"GROUP BY / HAVING / ORDER BY", title:"Total price by pharmacy", sql:`SELECT Pharmacy_Name, SUM(Price) AS Total_Price FROM Sells GROUP BY Pharmacy_Name HAVING SUM(Price)>50 ORDER BY Total_Price DESC;`},
  {id:"group3", category:"GROUP BY / HAVING / ORDER BY", title:"Average experience by specialty", sql:`SELECT Specialty, AVG(Years_Experience) AS Avg_Experience FROM Doctor GROUP BY Specialty HAVING AVG(Years_Experience)>5 ORDER BY Avg_Experience DESC;`},
  {id:"group4", category:"GROUP BY / HAVING / ORDER BY", title:"Total prescribed quantity for each drug", sql:`SELECT Company_Name, Trade_Name, SUM(Quantity) AS Total_Quantity FROM Prescription GROUP BY Company_Name,Trade_Name HAVING SUM(Quantity)>=5 ORDER BY Total_Quantity DESC;`},
  {id:"group5", category:"GROUP BY / HAVING / ORDER BY", title:"Maximum price by pharmacy", sql:`SELECT Pharmacy_Name, MAX(Price) AS Maximum_Price FROM Sells GROUP BY Pharmacy_Name HAVING MAX(Price)>50 ORDER BY Maximum_Price DESC;`},
  {id:"sub1", category:"Single-row subquery", title:"Drugs priced above average", sql:`SELECT Trade_Name, Price FROM Sells WHERE Price>(SELECT AVG(Price) FROM Sells);`},
  {id:"sub2", category:"Single-row subquery", title:"Doctor(s) with highest experience", sql:`SELECT Doctor_ID, Doctor_Name, Years_Experience FROM Doctor WHERE Years_Experience=(SELECT MAX(Years_Experience) FROM Doctor);`},
  {id:"sub3", category:"Multiple-row subquery", title:"Patients who have received prescriptions", sql:`SELECT Patient_ID, Patient_Name FROM Patient WHERE Patient_ID IN (SELECT Patient_ID FROM Prescription);`},
  {id:"sub4", category:"Multiple-row subquery", title:"Drugs sold in Hubballi", sql:`SELECT Company_Name, Trade_Name FROM Drug WHERE (Company_Name,Trade_Name) IN (SELECT s.Company_Name,s.Trade_Name FROM Sells s JOIN Pharmacy ph ON s.Pharmacy_Name=ph.Pharmacy_Name WHERE ph.Address LIKE '%Hubballi%');`},
  {id:"sub5", category:"Correlated subquery", title:"Doctors with more than one prescription", sql:`SELECT d.Doctor_ID,d.Doctor_Name FROM Doctor d WHERE (SELECT COUNT(*) FROM Prescription pr WHERE pr.Doctor_ID=d.Doctor_ID)>1;`},
  {id:"exists1", category:"EXISTS", title:"Doctors who issued at least one prescription", sql:`SELECT d.Doctor_ID,d.Doctor_Name FROM Doctor d WHERE EXISTS (SELECT 1 FROM Prescription pr WHERE pr.Doctor_ID=d.Doctor_ID);`},
  {id:"exists2", category:"NOT EXISTS", title:"Patients without prescriptions", sql:`SELECT p.Patient_ID,p.Patient_Name FROM Patient p WHERE NOT EXISTS (SELECT 1 FROM Prescription pr WHERE pr.Patient_ID=p.Patient_ID);`},
  {id:"view1", category:"Simple View", title:"Pharmacy contact view", sql:`CREATE OR REPLACE VIEW Pharmacy_Contact_View AS SELECT Pharmacy_Name,Address,Phone_No FROM Pharmacy;`},
  {id:"view2", category:"Complex View", title:"Prescription detail view", sql:`CREATE OR REPLACE VIEW Prescription_Detail_View AS SELECT pr.Prescription_ID,d.Doctor_Name,p.Patient_Name,g.Trade_Name,pr.Prescription_Date,pr.Quantity FROM Prescription pr JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID JOIN Patient p ON pr.Patient_ID=p.Patient_ID JOIN Drug g ON pr.Company_Name=g.Company_Name AND pr.Trade_Name=g.Trade_Name;`}
];

app.get("/api/health", async (_req,res) => {
  try { const [r]=await pool.query("SELECT DATABASE() AS db, 1 AS connected"); res.json({ok:true,...r[0]}); }
  catch(e){res.status(500).json({ok:false,message:e.message});}
});
app.get("/api/modules", (_req,res)=>res.json(Object.entries(definitions).map(([key,v])=>({key,label:v.label,fields:v.fields,pk:v.pk}))));
app.get("/api/dashboard", async (_req,res)=>{
  try {
    const counts={};
    for (const [key,d] of Object.entries(definitions)) {
      const [r]=await pool.query(`SELECT COUNT(*) AS total FROM \`${d.table}\``);
      counts[key]=Number(r[0].total);
    }
    const [recent]=await pool.query(`SELECT pr.Prescription_ID, d.Doctor_Name, p.Patient_Name, pr.Trade_Name, pr.Quantity, pr.Prescription_Date
      FROM Prescription pr JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID
      JOIN Patient p ON pr.Patient_ID=p.Patient_ID ORDER BY pr.Prescription_Date DESC LIMIT 6`);
    res.json({counts,recent});
  } catch(e){res.status(500).json({message:e.message});}
});
app.get("/api/data/:module", async (req,res)=>{
  const d=definitions[req.params.module]; if(!d) return res.status(404).json({message:"Unknown module"});
  try { const [rows]=await pool.query(`SELECT * FROM \`${d.table}\` ORDER BY ${d.pk.map(c=>`\`${c}\``).join(", ")} LIMIT 500`); res.json({rows,definition:d}); }
  catch(e){res.status(500).json({message:e.message});}
});
app.post("/api/data/:module", async (req,res)=>{
  const d=definitions[req.params.module]; if(!d) return res.status(404).json({message:"Unknown module"});
  const values=req.body || {};
  const cols=d.columns.filter(c=>values[c]!==undefined && values[c]!=="" );
  if(!cols.length) return res.status(400).json({message:"Enter at least one value"});
  try {
    const sql=`INSERT INTO \`${d.table}\` (${cols.map(c=>`\`${c}\``).join(",")}) VALUES (${cols.map(()=>"?").join(",")})`;
    const [r]=await pool.execute(sql,cols.map(c=>values[c]));
    res.json({ok:true,insertId:r.insertId});
  } catch(e){res.status(400).json({message:e.message});}
});
app.put("/api/data/:module", async (req,res)=>{
  const d=definitions[req.params.module]; if(!d) return res.status(404).json({message:"Unknown module"});
  const {key,values}=req.body||{};
  if(!key||!values) return res.status(400).json({message:"Key and values are required"});
  const cols=d.columns.filter(c=>!d.pk.includes(c)&&values[c]!==undefined);
  if(!cols.length) return res.status(400).json({message:"No editable values supplied"});
  try {
    const where=d.pk.map(c=>`\`${c}\`=?`).join(" AND ");
    const params=[...cols.map(c=>values[c]),...d.pk.map(c=>key[c])];
    const [r]=await pool.execute(`UPDATE \`${d.table}\` SET ${cols.map(c=>`\`${c}\`=?`).join(",")} WHERE ${where}`,params);
    res.json({ok:true,affectedRows:r.affectedRows});
  } catch(e){res.status(400).json({message:e.message});}
});
app.delete("/api/data/:module", async (req,res)=>{
  const d=definitions[req.params.module]; if(!d) return res.status(404).json({message:"Unknown module"});
  const key=req.body||{};
  if(!d.pk.every(c=>key[c]!==undefined)) return res.status(400).json({message:"All primary key values are required"});
  try {
    const where=d.pk.map(c=>`\`${c}\`=?`).join(" AND ");
    const [r]=await pool.execute(`DELETE FROM \`${d.table}\` WHERE ${where}`,d.pk.map(c=>key[c]));
    res.json({ok:true,affectedRows:r.affectedRows});
  } catch(e){res.status(400).json({message:e.message});}
});
app.get("/api/queries", (_req,res)=>res.json(queryCatalog.map(({id,category,title})=>({id,category,title}))));
app.get("/api/query/:id", (req,res)=>{
  const q=queryCatalog.find(x=>x.id===req.params.id);
  if(!q)return res.status(404).json({message:"Unknown query"});
  res.json({id:q.id,category:q.category,title:q.title,sql:q.sql});
});
app.post("/api/queries/:id/run", async (req,res)=>{
  const q=queryCatalog.find(x=>x.id===req.params.id); if(!q) return res.status(404).json({message:"Unknown query"});
  try {
    const [result]=await pool.query(q.sql);
    res.json({title:q.title,category:q.category,sql:q.sql,rows:Array.isArray(result)?result:[],message:Array.isArray(result)?`${result.length} row(s) returned`:"Query executed"});
  } catch(e){res.status(400).json({message:e.message,sql:q.sql});}
});
app.get("/api/views/:name", async (req,res)=>{
  const allowed={pharmacy:"Pharmacy_Contact_View",prescription:"Prescription_Detail_View"};
  const name=allowed[req.params.name]; if(!name)return res.status(404).json({message:"Unknown view"});
  try {const [rows]=await pool.query(`SELECT * FROM \`${name}\``);res.json({rows});}
  catch(e){res.status(400).json({message:e.message});}
});
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({message:"Unexpected server error"});});
const port=Number(process.env.PORT||3000);
app.listen(port,()=>console.log(`Pharmacy DBMS running at http://localhost:${port}`));
