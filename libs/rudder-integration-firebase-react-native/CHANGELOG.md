# Changelog

This file was generated using [@jscutlery/semver](https://github.com/jscutlery/semver).

## [2.4.1](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.4.0...rudder-integration-firebase-react-native@2.4.1) (2026-12-09)


### Bug Fixes

* **android:** skip agp 8.7.2 classpath when the host project provides agp ([#780](https://github.com/rudderlabs/rudder-sdk-react-native/issues/780)) ([b11f2cb](https://github.com/rudderlabs/rudder-sdk-react-native/commit/b11f2cbb13f00eb0ac626405f080bc939ea79f72))

## [2.4.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.3.1...rudder-integration-firebase-react-native@2.4.0) (2026-12-01)


### Features

* **firebase:** add swift package manager support ([#761](https://github.com/rudderlabs/rudder-sdk-react-native/issues/761)) ([44a7196](https://github.com/rudderlabs/rudder-sdk-react-native/commit/44a7196af82f436246c20f65393564af3fa1a859))


### Bug Fixes

* **android:** skip explicit Kotlin plugin when AGP registers the kotlin extension ([#696](https://github.com/rudderlabs/rudder-sdk-react-native/issues/696)) ([e0af869](https://github.com/rudderlabs/rudder-sdk-react-native/commit/e0af869c062303983988a9ed46dfe9f18f8e6788))

## [2.3.1](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.3.0...rudder-integration-firebase-react-native@2.3.1) (2026-08-27)


### Bug Fixes

* **build:** restore packaged assets in libs after nx 22 migration ([#691](https://github.com/rudderlabs/rudder-sdk-react-native/issues/691)) ([cfb510a](https://github.com/rudderlabs/rudder-sdk-react-native/commit/cfb510a37213c89f72bc3ecb8302c04a5dec05dd))

## [2.3.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.2.0...rudder-integration-firebase-react-native@2.3.0) (2026-06-02)


### Features

* **firebase:** update firebase integration minimum version for iOS and Android ([#610](https://github.com/rudderlabs/rudder-sdk-react-native/issues/610)) ([fb32dd9](https://github.com/rudderlabs/rudder-sdk-react-native/commit/fb32dd9a2df33dfecc80942a05b707dd8bf80163)), closes [#614](https://github.com/rudderlabs/rudder-sdk-react-native/issues/614) [#611](https://github.com/rudderlabs/rudder-sdk-react-native/issues/611)
* align with Nx 20 plugin path renames; bundled output preserves native async/await instead of downleveling to ES5 helpers ([#610](https://github.com/rudderlabs/rudder-sdk-react-native/issues/610)) ([fb32dd9](https://github.com/rudderlabs/rudder-sdk-react-native/commit/fb32dd9a2df33dfecc80942a05b707dd8bf80163))

## [2.2.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.1.0...rudder-integration-firebase-react-native@2.2.0) (2025-10-15)


### Features

* **firebase:** bump the minimum rudder-firebase version to the latest version ([#494](https://github.com/rudderlabs/rudder-sdk-react-native/issues/494)) ([e308884](https://github.com/rudderlabs/rudder-sdk-react-native/commit/e30888462c111d54a46dafe463726bde1cbd5368))

## [2.1.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@2.0.0...rudder-integration-firebase-react-native@2.1.0) (2025-07-29)


### Features

* update Rudder-Firebase integration to the latest version ([#466](https://github.com/rudderlabs/rudder-sdk-react-native/issues/466)) ([71770ae](https://github.com/rudderlabs/rudder-sdk-react-native/commit/71770ae381306153382315033f43df42db022038))

## [2.0.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.2.0...rudder-integration-firebase-react-native@2.0.0) (2025-06-05)


### ⚠ BREAKING CHANGES

* **firebase:** add support for new react native architecture (#450)

### Features

* **firebase:** add support for new react native architecture ([#450](https://github.com/rudderlabs/rudder-sdk-react-native/issues/450)) ([4fe8551](https://github.com/rudderlabs/rudder-sdk-react-native/commit/4fe8551a952f910c825c27be2cc5027d6803d75c))

## [1.2.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.1.0...rudder-integration-firebase-react-native@1.2.0) (2025-04-29)


### Features

* add React 19 support and resolve Snyk vulnerability ([#418](https://github.com/rudderlabs/rudder-sdk-react-native/issues/418)) ([793ae17](https://github.com/rudderlabs/rudder-sdk-react-native/commit/793ae17076d8f69404877eec07fea1b49c3ce304))

## [1.1.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.19...rudder-integration-firebase-react-native@1.1.0) (2024-04-09)


### Features

* **rudder-integration-firebase-react-native:** change linter to eslint ([4a347dc](https://github.com/rudderlabs/rudder-sdk-react-native/commit/4a347dc8498e3ff555bc5ebc01e8827000da7769))
* **rudder-integration-firebase-react-native:** change metro-react-native-babel-preset to @react-native/babel-preset ([2e95155](https://github.com/rudderlabs/rudder-sdk-react-native/commit/2e9515514606979d11f6a29b3d0db1c6e2f12e39))

## [1.0.19](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.18...rudder-integration-firebase-react-native@1.0.19) (2023-10-03)


### Bug Fixes

* **rudder-integration-firebase-react-native:** make firebase compatible with gradle 8 ([60bb0df](https://github.com/rudderlabs/rudder-sdk-react-native/commit/60bb0dfea23bc43c67131f986ccf50a6046960bb))
* **rudder-integration-firebase-react-native:** make firebase iOS SDKs compatible with dynamic and static frameworks ([6bb9481](https://github.com/rudderlabs/rudder-sdk-react-native/commit/6bb94817f3d94d102df2edf2bb3bead16ebc3015))

## [1.0.18](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.17...rudder-integration-firebase-react-native@1.0.18) (2023-06-22)


### Bug Fixes

* **rudder-integration-firebase-react-native:** firebase module synchronisation issue ([b1e1637](https://github.com/rudderlabs/rudder-sdk-react-native/commit/b1e16371cd9a06b910b5a4d9fdc3d9cd61905bfa))

## [1.0.17](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.16...rudder-integration-firebase-react-native@1.0.17) (2023-05-23)


### Bug Fixes

* **rudder-integration-firebase-react-native:** allow rudder android sdk version upto 2.0 ([b5648ae](https://github.com/rudderlabs/rudder-sdk-react-native/commit/b5648ae89f2b855c39d3b78e2546c85582484414))

## [1.0.16](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.15...rudder-integration-firebase-react-native@1.0.16) (2023-04-05)


### Bug Fixes

* **rudder-integration-firebase-react-native:** update the minimum version in the rn firebase ([528389e](https://github.com/rudderlabs/rudder-sdk-react-native/commit/528389ed18c38f97eb34823dc89204573a9875a1))

## [1.0.15](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.14...rudder-integration-firebase-react-native@1.0.15) (2023-03-30)


### Bug Fixes

* update the minimum version of CleverTap and native iOS SDK and fix Firebase version ([#196](https://github.com/rudderlabs/rudder-sdk-react-native/issues/196)) ([d75047e](https://github.com/rudderlabs/rudder-sdk-react-native/commit/d75047e170ab7d74fea6b2f7a32bead23a15bace))

## [1.0.14](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.13...rudder-integration-firebase-react-native@1.0.14) (2023-03-13)


### Bug Fixes

* peer dependency issue in sdks and remove typescript warning in alias api ([#184](https://github.com/rudderlabs/rudder-sdk-react-native/issues/184)) ([fd6cab2](https://github.com/rudderlabs/rudder-sdk-react-native/commit/fd6cab262d1cba21dfd7129caa1a53d614cb7783))

## [1.0.13](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.12...rudder-integration-firebase-react-native@1.0.13) (2023-02-22)


### Bug Fixes

* unhandled promise rejection in the rudder react-native sdk ([#175](https://github.com/rudderlabs/rudder-sdk-react-native/issues/175)) ([1c9c866](https://github.com/rudderlabs/rudder-sdk-react-native/commit/1c9c866dfd59ef751075ccbcbece36efd891d50b))

## [1.0.12](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.11...rudder-integration-firebase-react-native@1.0.12) (2023-02-03)


### Bug Fixes

* **rudder-integration-firebase-react-native:** add option to automatically detect dependencies ([7ac6977](https://github.com/rudderlabs/rudder-sdk-react-native/commit/7ac6977cd58b8ebb484ef37b420df6f67770360a))

## [1.0.11](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native@1.0.10...rudder-integration-firebase-react-native@1.0.11) (2023-01-19)

## [1.0.10](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-firebase-react-native-1.0.9...rudder-integration-firebase-react-native-1.0.10) (2023-01-11)
