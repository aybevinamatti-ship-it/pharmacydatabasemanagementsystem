-- Original project table definitions, adapted to the selected cloud database.
CREATE TABLE IF NOT EXISTS Pharmaceutical_Company (
  Company_Name VARCHAR(100) PRIMARY KEY,
  Phone_No VARCHAR(20) NOT NULL
);
CREATE TABLE IF NOT EXISTS Drug (
  Company_Name VARCHAR(100) NOT NULL,
  Trade_Name VARCHAR(100) NOT NULL,
  Drug_Name VARCHAR(100) NOT NULL,
  Formula VARCHAR(150) NOT NULL,
  PRIMARY KEY (Company_Name, Trade_Name),
  FOREIGN KEY (Company_Name) REFERENCES Pharmaceutical_Company(Company_Name)
);
CREATE TABLE IF NOT EXISTS Pharmacy (
  Pharmacy_Name VARCHAR(100) PRIMARY KEY,
  Address VARCHAR(200) NOT NULL,
  Phone_No VARCHAR(20) NOT NULL
);
CREATE TABLE IF NOT EXISTS Doctor (
  Doctor_ID INT PRIMARY KEY,
  Doctor_Name VARCHAR(100) NOT NULL,
  Specialty VARCHAR(80) NOT NULL,
  Years_Experience INT NOT NULL CHECK (Years_Experience >= 0)
);
CREATE TABLE IF NOT EXISTS Patient (
  Patient_ID INT PRIMARY KEY,
  Patient_Name VARCHAR(100) NOT NULL,
  Age INT NOT NULL CHECK (Age >= 0),
  Address VARCHAR(200) NOT NULL
);
CREATE TABLE IF NOT EXISTS Sells (
  Pharmacy_Name VARCHAR(100) NOT NULL,
  Company_Name VARCHAR(100) NOT NULL,
  Trade_Name VARCHAR(100) NOT NULL,
  Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0),
  PRIMARY KEY (Pharmacy_Name, Company_Name, Trade_Name),
  FOREIGN KEY (Pharmacy_Name) REFERENCES Pharmacy(Pharmacy_Name),
  FOREIGN KEY (Company_Name, Trade_Name) REFERENCES Drug(Company_Name, Trade_Name)
);
CREATE TABLE IF NOT EXISTS Contract (
  Contract_ID INT PRIMARY KEY,
  Company_Name VARCHAR(100) NOT NULL,
  Pharmacy_Name VARCHAR(100) NOT NULL,
  Start_Date DATE NOT NULL,
  End_Date DATE NOT NULL,
  Terms VARCHAR(300) NOT NULL,
  Supervisor VARCHAR(100) NOT NULL,
  CHECK (End_Date >= Start_Date),
  FOREIGN KEY (Company_Name) REFERENCES Pharmaceutical_Company(Company_Name),
  FOREIGN KEY (Pharmacy_Name) REFERENCES Pharmacy(Pharmacy_Name)
);
CREATE TABLE IF NOT EXISTS Prescription (
  Prescription_ID INT PRIMARY KEY,
  Doctor_ID INT NOT NULL,
  Patient_ID INT NOT NULL,
  Company_Name VARCHAR(100) NOT NULL,
  Trade_Name VARCHAR(100) NOT NULL,
  Prescription_Date DATE NOT NULL,
  Quantity INT NOT NULL CHECK (Quantity > 0),
  FOREIGN KEY (Doctor_ID) REFERENCES Doctor(Doctor_ID),
  FOREIGN KEY (Patient_ID) REFERENCES Patient(Patient_ID),
  FOREIGN KEY (Company_Name, Trade_Name) REFERENCES Drug(Company_Name, Trade_Name)
);

CREATE OR REPLACE VIEW Pharmacy_Contact_View AS
SELECT Pharmacy_Name, Address, Phone_No FROM Pharmacy;

CREATE OR REPLACE VIEW Prescription_Detail_View AS
SELECT pr.Prescription_ID,d.Doctor_Name,p.Patient_Name,g.Trade_Name,
       pr.Prescription_Date,pr.Quantity
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID
JOIN Patient p ON pr.Patient_ID=p.Patient_ID
JOIN Drug g ON pr.Company_Name=g.Company_Name AND pr.Trade_Name=g.Trade_Name;
