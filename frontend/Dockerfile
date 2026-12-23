FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Baked into the bundle at build time; same address as the app, nginx passes /api on.
ARG REACT_APP_API=/api
ARG REACT_APP_URL=
# "true" shows one-click sample logins; local use only.
ARG REACT_APP_DEMO_LOGIN=false
ENV REACT_APP_API=$REACT_APP_API REACT_APP_URL=$REACT_APP_URL \
    REACT_APP_DEMO_LOGIN=$REACT_APP_DEMO_LOGIN \
    DISABLE_ESLINT_PLUGIN=true GENERATE_SOURCEMAP=false
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
