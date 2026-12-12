-- Run once as the MySQL admin user. Change the password!
CREATE USER IF NOT EXISTS 'bazar'@'%' IDENTIFIED BY 'bazar_pass';
GRANT SELECT, INSERT, UPDATE, DELETE ON bazarbd.* TO 'bazar'@'%';
FLUSH PRIVILEGES;
