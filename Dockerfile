# The bundle is static JS, the same for every platform: build it once, natively,
# instead of a second webpack build of node 14 under QEMU for arm64.
FROM --platform=$BUILDPLATFORM node:14 AS build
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

# The runner only serves the static build, so it does not need node 14. An unpinned
# `yarn global add serve` on node 14 broke once serve's deps required node >= 16.
FROM node:22-alpine
WORKDIR /app

RUN npm install -g serve@14.2.8

COPY --from=build /app/build ./build

EXPOSE 3000

CMD ["serve", "build", "-l", "3000"]
