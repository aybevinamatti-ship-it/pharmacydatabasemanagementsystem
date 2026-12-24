CREATE DATABASE IF NOT EXISTS PharmacyDB;
USE PharmacyDB;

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

-- Insert sample rows only when the tables are empty.
INSERT IGNORE INTO Pharmaceutical_Company VALUES
('Sun Pharma','0801234501'),('Cipla','0801234502'),('Dr Reddys','0801234503'),
('Lupin','0801234504'),('Mankind Pharma','0801234505'),('Zydus','0801234506'),
('Torrent Pharma','0801234507'),('Alkem','0801234508'),('Abbott','0801234509'),('Glenmark','0801234510');

INSERT IGNORE INTO Drug VALUES
('Sun Pharma','Azithro','Azithromycin','C38H72N2O12'),
('Cipla','Paracip','Paracetamol','C8H9NO2'),
('Dr Reddys','Ibuzen','Ibuprofen','C13H18O2'),
('Lupin','Cetzine','Cetirizine','C21H25ClN2O3'),
('Mankind Pharma','Omez','Omeprazole','C17H19N3O3S'),
('Zydus','VitC','Ascorbic Acid','C6H8O6'),
('Torrent Pharma','Pantocid','Pantoprazole','C16H15F2N3O4S'),
('Alkem','Alkof','Cough Formula','Mixture'),
('Abbott','Dolo','Paracetamol','C8H9NO2'),
('Glenmark','Glemont','Montelukast','C35H36ClNO3S');

INSERT IGNORE INTO Pharmacy VALUES
('City Pharmacy','Hubballi','0836222101'),('Health Plus','Dharwad','0836222102'),
('Care Medicals','Belagavi','0836222103'),('MedPoint','Haveri','0836222104'),
('Life Pharmacy','Gadag','0836222105'),('GoodHealth','Davangere','0836222106'),
('WellCare','Ranebennur','0836222107'),('Janata Medicals','Hubballi','0836222108'),
('Apollo Corner','Dharwad','0836222109'),('Prime Medicals','Belagavi','0836222110');

INSERT IGNORE INTO Doctor VALUES
(1,'Dr Anil Rao','General Medicine',12),(2,'Dr Meera Shah','Dermatology',8),
(3,'Dr Kiran Patil','Paediatrics',10),(4,'Dr Nisha Kulkarni','ENT',7),
(5,'Dr Rahul Desai','Cardiology',15),(6,'Dr Sneha Joshi','General Medicine',6),
(7,'Dr Vivek Hegde','Orthopaedics',11),(8,'Dr Asha Naik','Dermatology',9),
(9,'Dr Manoj Shetty','Paediatrics',5),(10,'Dr Pooja Rao','ENT',13);

INSERT IGNORE INTO Patient VALUES
(1,'Ravi Kumar',24,'Hubballi'),(2,'Suma Patil',31,'Dharwad'),
(3,'Arjun Naik',12,'Belagavi'),(4,'Divya Rao',28,'Haveri'),
(5,'Manoj Hegde',45,'Gadag'),(6,'Kavya Joshi',36,'Davangere'),
(7,'Sanjay Shah',52,'Ranebennur'),(8,'Asha Kulkarni',19,'Hubballi'),
(9,'Nitin Desai',40,'Dharwad'),(10,'Priya Shetty',33,'Belagavi');

INSERT IGNORE INTO Sells VALUES
('City Pharmacy','Sun Pharma','Azithro',85.00),('Health Plus','Cipla','Paracip',25.00),
('Care Medicals','Dr Reddys','Ibuzen',32.50),('MedPoint','Lupin','Cetzine',18.00),
('Life Pharmacy','Mankind Pharma','Omez',55.00),('GoodHealth','Zydus','VitC',40.00),
('WellCare','Torrent Pharma','Pantocid',90.00),('Janata Medicals','Alkem','Alkof',72.00),
('Apollo Corner','Abbott','Dolo',30.00),('Prime Medicals','Glenmark','Glemont',110.00);

INSERT IGNORE INTO Contract VALUES
(1,'Sun Pharma','City Pharmacy','2026-01-01','2027-01-01','Annual supply','Ramesh'),
(2,'Cipla','Health Plus','2026-01-05','2027-01-05','Priority stock','Sujatha'),
(3,'Dr Reddys','Care Medicals','2026-02-01','2027-02-01','Monthly supply','Mahesh'),
(4,'Lupin','MedPoint','2026-02-10','2027-02-10','Standard supply','Geetha'),
(5,'Mankind Pharma','Life Pharmacy','2026-03-01','2027-03-01','Bulk discount','Prakash'),
(6,'Zydus','GoodHealth','2026-03-05','2027-03-05','Quarterly review','Latha'),
(7,'Torrent Pharma','WellCare','2026-04-01','2027-04-01','Priority delivery','Suresh'),
(8,'Alkem','Janata Medicals','2026-04-10','2027-04-10','Annual supply','Kavitha'),
(9,'Abbott','Apollo Corner','2026-05-01','2027-05-01','Standard supply','Ravi'),
(10,'Glenmark','Prime Medicals','2026-05-05','2027-05-05','Bulk purchase','Anita');

INSERT IGNORE INTO Prescription VALUES
(1,1,1,'Sun Pharma','Azithro','2026-06-01',10),
(2,2,2,'Cipla','Paracip','2026-06-02',15),
(3,3,3,'Dr Reddys','Ibuzen','2026-06-03',8),
(4,4,4,'Lupin','Cetzine','2026-06-04',12),
(5,5,5,'Mankind Pharma','Omez','2026-06-05',10),
(6,6,6,'Zydus','VitC','2026-06-06',6),
(7,7,7,'Torrent Pharma','Pantocid','2026-06-07',20),
(8,8,8,'Alkem','Alkof','2026-06-08',4),
(9,9,9,'Abbott','Dolo','2026-06-09',14),
(10,10,10,'Glenmark','Glemont','2026-06-10',10);

CREATE OR REPLACE VIEW Pharmacy_Contact_View AS
SELECT Pharmacy_Name, Address, Phone_No FROM Pharmacy;

CREATE OR REPLACE VIEW Prescription_Detail_View AS
SELECT pr.Prescription_ID,d.Doctor_Name,p.Patient_Name,g.Trade_Name,
       pr.Prescription_Date,pr.Quantity
FROM Prescription pr
JOIN Doctor d ON pr.Doctor_ID=d.Doctor_ID
JOIN Patient p ON pr.Patient_ID=p.Patient_ID
JOIN Drug g ON pr.Company_Name=g.Company_Name AND pr.Trade_Name=g.Trade_Name;


SELECT * FROM pharmaceutical_company
