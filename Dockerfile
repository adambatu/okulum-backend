FROM node:18-alpine

WORKDIR /app

# Package dosyalarını kopyala
COPY package*.json ./

# Bağımlılıkları yükle
RUN npm install

# Kaynak kodları kopyala
COPY . .

# Port 3001'i aç
EXPOSE 3001

# Uygulamayı başlat
CMD ["npm", "run", "dev"] 