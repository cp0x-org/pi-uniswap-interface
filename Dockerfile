FROM node:14 AS build
WORKDIR /app

# Node 14 по умолчанию даёт ~2 GB heap — минификации большого бандла webpack этого мало
# (тихий OOM-kill на фазе "Creating an optimized production build...").
ENV NODE_OPTIONS=--max_old_space_size=4096
# Sourcemap-ы в проде не нужны, а память/время сборки экономят заметно.
ENV GENERATE_SOURCEMAP=false
# CRA роняет build при warning-ах, если CI=true; buildkit иногда его выставляет.
ENV CI=false

COPY . .

RUN yarn install --frozen-lockfile
RUN yarn build

FROM node:14-alpine
WORKDIR /app

COPY --from=build /app/build ./build

RUN yarn global add serve

EXPOSE 3000

CMD ["serve", "build", "-l", "3000"]
