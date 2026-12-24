-- Fictional educational data only. No real patient information.
INSERT IGNORE INTO Pharmaceutical_Company VALUES
('Aster Labs','0000000001'),('Meridian Pharma','0000000002'),('Nova Remedies','0000000003'),('VitaMed','0000000004');
INSERT IGNORE INTO Drug VALUES
('Aster Labs','Aster-P','Paracetamol','C8H9NO2'),('Aster Labs','Aster-C','Cetirizine','C21H25ClN2O3'),
('Meridian Pharma','Meri-M','Metformin','C4H11N5'),('Meridian Pharma','Meri-A','Amoxicillin','C16H19N3O5S'),
('Nova Remedies','Nova-I','Ibuprofen','C13H18O2'),('Nova Remedies','Nova-O','Omeprazole','C17H19N3O3S'),
('VitaMed','Vita-A','Ascorbic acid','C6H8O6'),('VitaMed','Vita-D','Cholecalciferol','C27H44O');
INSERT IGNORE INTO Pharmacy VALUES
('Central Pharmacy','Hubballi','0000000011'),('Green Cross Pharmacy','Dharwad','0000000012'),('WellCare Pharmacy','Belagavi','0000000013'),('City Health Pharmacy','Hubballi','0000000014');
INSERT IGNORE INTO Doctor VALUES
(101,'Demo Dr. Arjun','General Medicine',8),(102,'Demo Dr. Meera','Cardiology',13),(103,'Demo Dr. Nisha','Dermatology',6),(104,'Demo Dr. Kiran','Pediatrics',11),(105,'Demo Dr. Neel','General Medicine',3);
INSERT IGNORE INTO Patient VALUES
(201,'Demo Patient A',25,'Hubballi'),(202,'Demo Patient B',42,'Dharwad'),(203,'Demo Patient C',31,'Belagavi'),(204,'Demo Patient D',56,'Hubballi'),(205,'Demo Patient E',19,'Dharwad'),(206,'Demo Patient F',35,'Hubballi');
INSERT IGNORE INTO Sells VALUES
('Central Pharmacy','Aster Labs','Aster-P',32.50),('Central Pharmacy','Aster Labs','Aster-C',48.00),('Central Pharmacy','Nova Remedies','Nova-I',65.00),('Central Pharmacy','Meridian Pharma','Meri-M',72.50),('Green Cross Pharmacy','Aster Labs','Aster-P',35.00),('Green Cross Pharmacy','Meridian Pharma','Meri-A',94.00),('Green Cross Pharmacy','VitaMed','Vita-A',45.00),('WellCare Pharmacy','Nova Remedies','Nova-O',87.00),('WellCare Pharmacy','VitaMed','Vita-D',120.00),('City Health Pharmacy','Meridian Pharma','Meri-M',78.50),('City Health Pharmacy','Nova Remedies','Nova-I',69.00),('City Health Pharmacy','VitaMed','Vita-A',44.00);
INSERT IGNORE INTO Contract VALUES
(301,'Aster Labs','Central Pharmacy',DATE_SUB(CURDATE(),INTERVAL 100 DAY),DATE_ADD(CURDATE(),INTERVAL 260 DAY),'Annual supply','Demo Supervisor A'),
(302,'Meridian Pharma','Green Cross Pharmacy',DATE_SUB(CURDATE(),INTERVAL 80 DAY),DATE_ADD(CURDATE(),INTERVAL 100 DAY),'Quarterly supply','Demo Supervisor B'),
(303,'Nova Remedies','WellCare Pharmacy',DATE_SUB(CURDATE(),INTERVAL 45 DAY),DATE_ADD(CURDATE(),INTERVAL 45 DAY),'Monthly supply','Demo Supervisor C'),
(304,'VitaMed','City Health Pharmacy',DATE_SUB(CURDATE(),INTERVAL 200 DAY),DATE_ADD(CURDATE(),INTERVAL 10 DAY),'Annual supply','Demo Supervisor D');
INSERT IGNORE INTO Prescription VALUES
(401,101,201,'Aster Labs','Aster-P',DATE_SUB(CURDATE(),INTERVAL 10 DAY),10),
(402,102,202,'Meridian Pharma','Meri-M',DATE_SUB(CURDATE(),INTERVAL 8 DAY),20),
(403,103,203,'Aster Labs','Aster-C',DATE_SUB(CURDATE(),INTERVAL 6 DAY),5),
(404,101,204,'Nova Remedies','Nova-I',DATE_SUB(CURDATE(),INTERVAL 4 DAY),8),
(405,104,205,'VitaMed','Vita-A',DATE_SUB(CURDATE(),INTERVAL 2 DAY),12),
(406,102,201,'Meridian Pharma','Meri-A',CURDATE(),6);
