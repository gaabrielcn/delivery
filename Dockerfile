# Site (Angular) e API (Spring Boot) numa imagem só: o site fica no mesmo endereço da API.
# Para testar no computador: docker build -t delivery . && docker run -p 8080:8080 --env-file .env delivery

# 1) Monta o site
FROM node:24-slim AS site
WORKDIR /site
COPY deliverymds-frontend/package.json deliverymds-frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY deliverymds-frontend/ ./
RUN npx ng build --configuration production

# 2) Monta a API com o site dentro
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /api
COPY deliverymds-backend/pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY deliverymds-backend/src/ src/
COPY --from=site /site/dist/deliverymds-frontend/browser/ src/main/resources/static/
RUN mvn -B -q -DskipTests package && cp target/delivery-api-*.jar /api/app.jar

# 3) Imagem final: só o Java e o programa
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S loja && adduser -S loja -G loja
COPY --from=api /api/app.jar app.jar
USER loja
# Ajustado para servidores pequenos (512 MB de memória e pouca CPU): TieredStopAtLevel=1
# faz o programa abrir na metade do tempo, o que importa no plano grátis, que desliga quando fica parado.
ENV SPRING_PROFILES_ACTIVE=prod \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50 -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=48m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
