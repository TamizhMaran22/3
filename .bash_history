cd
sudo apt update
sudo apt install mysql-server
sudo yum update
sudo yum install https://dev.mysql.com/get/mysql84-community-release-el9-1.noarch.rpm -y
sudo yum install mysql-community-server -y
sudo systemctl status mysq
sudo systemctl status mysql
sudo systemctl status mysqld
sudo systemctl start mysqld
mkdir database
cd database/
vim schema.sql
cd ..
cd database/
vim schema.sql 
cd
mysql -h project.cv8acc0sml57.ap-south-1.rds.amazonaws.com -P 3306 -u admin -p
mysql -h project.cv8acc0sml57.ap-south-1.rds.amazonaws.com -P 3306 -u admin -p < /root/database/schema.sql 
mysql -h project.cv8acc0sml57.ap-south-1.rds.amazonaws.com -P 3306 -u admin -p
ll
mkdir backend
cd  backend/
vim .env
vim .env
ll
vim package.json
vim package.json
vim server.js
ll
ls -la
mkdir config
cd config/
vim db.js
ll
cd ..
mkdir routes
ll'
ll
cd routes/
ll
vim api.js
vim auth.js 
vim shop.js
ll
cd ..
npm install
sudo yum update -y
sudo amazon-linux-extras enable nodejs18
sudo yum install -y nodejs npm
node -v
npm -v
npm install
npm install -gpm2
pm2 start server.js 
npm install -g pm2
pm2 start server.js 
pm2 l
pm2 log
pm2 save
pm2 startup
ll
exit
curl localhost:4000
exit
cd
pm2 l
pm2 log
exit
cd
mysql -h project.cv8acc0sml57.ap-south-1.rds.amazonaws.com -P 3306 -u admin -p
cd
pm2 l
pm2 log
cd .pm2/
ll
cd
pm2 stop all
pm2 start all
cd
