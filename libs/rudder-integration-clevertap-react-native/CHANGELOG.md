# Changelog

This file was generated using [@jscutlery/semver](https://github.com/jscutlery/semver).

## [2.0.1](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@2.0.0...rudder-integration-clevertap-react-native@2.0.1) (2026-12-09)


### Bug Fixes

* **clevertap:** remove unused android gson dependency ([#806](https://github.com/rudderlabs/rudder-sdk-react-native/issues/806)) ([028b39c](https://github.com/rudderlabs/rudder-sdk-react-native/commit/028b39c65d2d8833a0aa48e4a0eccdb213881c5b))

## [2.0.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.4.1...rudder-integration-clevertap-react-native@2.0.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* **clevertap:** add swift package manager support ([#759](https://github.com/rudderlabs/rudder-sdk-react-native/issues/759))

### Features

* **clevertap:** add swift package manager support ([#759](https://github.com/rudderlabs/rudder-sdk-react-native/issues/759)) ([ceb2f17](https://github.com/rudderlabs/rudder-sdk-react-native/commit/ceb2f17d24c9f311a09eebe31b0cf0ea6b26335d))


### Bug Fixes

* **android:** remove legacy AGP classpaths from integration libraries ([#750](https://github.com/rudderlabs/rudder-sdk-react-native/issues/750)) ([b46d204](https://github.com/rudderlabs/rudder-sdk-react-native/commit/b46d2049e5383d48339955f07e0ffafffd1e5a87))
* remove the react-native peer upper bound from integrations ([#751](https://github.com/rudderlabs/rudder-sdk-react-native/issues/751)) ([6c8df76](https://github.com/rudderlabs/rudder-sdk-react-native/commit/6c8df76a3f4d347d29b256ef832d462a89353ce4))
* sdk-7055 remove the react-native peer upper bound from integrations ([6c8df76](https://github.com/rudderlabs/rudder-sdk-react-native/commit/6c8df76a3f4d347d29b256ef832d462a89353ce4))

## [1.4.1](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.4.0...rudder-integration-clevertap-react-native@1.4.1) (2026-08-27)


### Bug Fixes

* **build:** restore packaged assets in libs after nx 22 migration ([#691](https://github.com/rudderlabs/rudder-sdk-react-native/issues/691)) ([cfb510a](https://github.com/rudderlabs/rudder-sdk-react-native/commit/cfb510a37213c89f72bc3ecb8302c04a5dec05dd))

## [1.4.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.3.0...rudder-integration-clevertap-react-native@1.4.0) (2026-06-02)


### Features

* align with Nx 20 plugin path renames; bundled output preserves native async/await instead of downleveling to ES5 helpers ([#610](https://github.com/rudderlabs/rudder-sdk-react-native/issues/610)) ([fb32dd9](https://github.com/rudderlabs/rudder-sdk-react-native/commit/fb32dd9a2df33dfecc80942a05b707dd8bf80163))

## [1.3.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.2.0...rudder-integration-clevertap-react-native@1.3.0) (2026-01-15)


### Features

* add React Native 0.83 and Gradle 9.0 compatibility ([#540](https://github.com/rudderlabs/rudder-sdk-react-native/issues/540)) ([9d93202](https://github.com/rudderlabs/rudder-sdk-react-native/commit/9d93202c784f401dbf16c5c58e7546467a3829fd))

## [1.2.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.1.0...rudder-integration-clevertap-react-native@1.2.0) (2025-04-29)


### Features

* add React 19 support and resolve Snyk vulnerability ([#418](https://github.com/rudderlabs/rudder-sdk-react-native/issues/418)) ([793ae17](https://github.com/rudderlabs/rudder-sdk-react-native/commit/793ae17076d8f69404877eec07fea1b49c3ce304))

## [1.1.0](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.12...rudder-integration-clevertap-react-native@1.1.0) (2024-04-09)


### Features

* **rudder-integration-clevertap-react-native:** change linter to eslint ([80f3728](https://github.com/rudderlabs/rudder-sdk-react-native/commit/80f37288ccb9face5c8b4395dc7567ec3cd7f411))
* **rudder-integration-clevertap-react-native:** change metro-react-native-babel-preset to @react-native/babel-preset ([6f5ad65](https://github.com/rudderlabs/rudder-sdk-react-native/commit/6f5ad65ebb91d40b0aa7d4ccf6ab3f902bb41f5f))

## [1.0.12](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.11...rudder-integration-clevertap-react-native@1.0.12) (2023-10-03)


### Bug Fixes

* **rudder-integration-clevertap-react-native:** make clevertap compatible with gradle 8 ([593d7d3](https://github.com/rudderlabs/rudder-sdk-react-native/commit/593d7d365da8fd325fb052a60dbfd6a6ef552d74))
* **rudder-integration-clevertap-react-native:** make clevertap iOS SDKs compatible with dynamic and static frameworks ([2f2f6dd](https://github.com/rudderlabs/rudder-sdk-react-native/commit/2f2f6ddc27e848e4e7a704e51cc2f132a4300617))

## [1.0.11](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.10...rudder-integration-clevertap-react-native@1.0.11) (2023-06-22)


### Bug Fixes

* **rudder-integration-clevertap-react-native:** clevertap module synchronisation issue ([9f4aee6](https://github.com/rudderlabs/rudder-sdk-react-native/commit/9f4aee6e253ba212f5ba7e3d860273d19e60c312))

## [1.0.10](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.9...rudder-integration-clevertap-react-native@1.0.10) (2023-05-23)


### Bug Fixes

* **rudder-integration-clevertap-react-native:** allow rudder android sdk version upto 2.0 ([6432de3](https://github.com/rudderlabs/rudder-sdk-react-native/commit/6432de34f9f0e47a5f69b781f984a0e592a4b096))

## [1.0.9](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.8...rudder-integration-clevertap-react-native@1.0.9) (2023-03-30)


### Bug Fixes

* update the minimum version of CleverTap and native iOS SDK and fix Firebase version ([#196](https://github.com/rudderlabs/rudder-sdk-react-native/issues/196)) ([d75047e](https://github.com/rudderlabs/rudder-sdk-react-native/commit/d75047e170ab7d74fea6b2f7a32bead23a15bace))

## [1.0.8](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.7...rudder-integration-clevertap-react-native@1.0.8) (2023-03-23)


### Bug Fixes

* update the minimum version in the react native clevertap ([#188](https://github.com/rudderlabs/rudder-sdk-react-native/issues/188)) ([2f3150c](https://github.com/rudderlabs/rudder-sdk-react-native/commit/2f3150cc6ec1f959f0b5b20769e80ab14d8bb0d7))

## [1.0.7](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.6...rudder-integration-clevertap-react-native@1.0.7) (2023-03-13)


### Bug Fixes

* peer dependency issue in sdks and remove typescript warning in alias api ([#184](https://github.com/rudderlabs/rudder-sdk-react-native/issues/184)) ([fd6cab2](https://github.com/rudderlabs/rudder-sdk-react-native/commit/fd6cab262d1cba21dfd7129caa1a53d614cb7783))

## [1.0.6](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.5...rudder-integration-clevertap-react-native@1.0.6) (2023-02-22)


### Bug Fixes

* unhandled promise rejection in the rudder react-native sdk ([#175](https://github.com/rudderlabs/rudder-sdk-react-native/issues/175)) ([1c9c866](https://github.com/rudderlabs/rudder-sdk-react-native/commit/1c9c866dfd59ef751075ccbcbece36efd891d50b))

## [1.0.5](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.4...rudder-integration-clevertap-react-native@1.0.5) (2023-02-03)


### Bug Fixes

* **rudder-integration-clevertap-react-native:** add option to automatically detect dependencies ([f1febae](https://github.com/rudderlabs/rudder-sdk-react-native/commit/f1febaebace7ac6883ba9eafbf1e33a6e71af749))

## [1.0.4](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native@1.0.3...rudder-integration-clevertap-react-native@1.0.4) (2023-01-19)

## [1.0.3](https://github.com/rudderlabs/rudder-sdk-react-native/compare/rudder-integration-clevertap-react-native-1.0.2...rudder-integration-clevertap-react-native-1.0.3) (2023-01-11)
