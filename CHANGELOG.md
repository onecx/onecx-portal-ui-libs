## [9.7.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.6.1...v9.7.0) (2026-12-31)

### Features

* add a configuration key for the styles timeout ([#2122](https://github.com/onecx/onecx-portal-ui-libs/issues/2122)) ([d51eef4](https://github.com/onecx/onecx-portal-ui-libs/commit/d51eef486736eb6729ddb107b3f6add7da387195))

### Chores

* remove Jest configuration and dependencies ([#2121](https://github.com/onecx/onecx-portal-ui-libs/issues/2121)) ([2a8688b](https://github.com/onecx/onecx-portal-ui-libs/commit/2a8688bb2027053d1533c5cdb10ce4a92f83a42c)), closes [onecx/internal-tasks#1914](https://github.com/onecx/internal-tasks/issues/1914)

## [9.6.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.6.0...v9.6.1) (2026-12-31)

### Bug Fixes

* **a11y:** ARIA validity sweep, prohibited labels removed, toggle names pinned, attribution table ([#1881](https://github.com/onecx/onecx-portal-ui-libs/issues/1881)) ([7cda070](https://github.com/onecx/onecx-portal-ui-libs/commit/7cda070616fc4561ee162bc368ed6927321c8ad7))
* **accelerator:** detect Vitest in isTest ([#2106](https://github.com/onecx/onecx-portal-ui-libs/issues/2106)) ([fd4c09a](https://github.com/onecx/onecx-portal-ui-libs/commit/fd4c09a78f7d338f6519fdc5b476791e10291121)), closes [onecx/internal-tasks#2032](https://github.com/onecx/internal-tasks/issues/2032)
* implement issue [#1513](https://github.com/onecx/onecx-portal-ui-libs/issues/1513) - Ignore stale and failed deactivation checks in useGuardDeactivation ([#1998](https://github.com/onecx/onecx-portal-ui-libs/issues/1998)) ([92a489b](https://github.com/onecx/onecx-portal-ui-libs/commit/92a489b985e1ed1c88a3fdb394e2ab2f9a8124e6))
* return the promise from the style update functions ([#2119](https://github.com/onecx/onecx-portal-ui-libs/issues/2119)) ([dc472ed](https://github.com/onecx/onecx-portal-ui-libs/commit/dc472ed99f12dd175a7cecc7fb10a401ad69c2a6))

### Chores

* add shared Vitest config factory for the libs ([#2075](https://github.com/onecx/onecx-portal-ui-libs/issues/2075)) ([c87e476](https://github.com/onecx/onecx-portal-ui-libs/commit/c87e4760631b016e8f74d7f985d68851efb12d4b)), closes [onecx/internal-tasks#1872](https://github.com/onecx/internal-tasks/issues/1872)
* add Vitest devDependencies ([#2074](https://github.com/onecx/onecx-portal-ui-libs/issues/2074)) ([dcf1315](https://github.com/onecx/onecx-portal-ui-libs/commit/dcf1315eefd55997f6ccb25de1f5cb58e222c01c)), closes [onecx/internal-tasks#1871](https://github.com/onecx/internal-tasks/issues/1871)
* move the first accelerator specs to Vitest ([#2079](https://github.com/onecx/onecx-portal-ui-libs/issues/2079)) ([10db4ae](https://github.com/onecx/onecx-portal-ui-libs/commit/10db4aeff6fceb41fcb0ed90df45636c32529e26)), closes [onecx/internal-tasks#1874](https://github.com/onecx/internal-tasks/issues/1874)
* move the first react-integration-interface specs to Vitest ([#2084](https://github.com/onecx/onecx-portal-ui-libs/issues/2084)) ([db241b6](https://github.com/onecx/onecx-portal-ui-libs/commit/db241b65273a7ae529db488b5f325a4ba1540f4a)), closes [onecx/internal-tasks#1882](https://github.com/onecx/internal-tasks/issues/1882)
* move the second batch of accelerator specs to Vitest ([#2085](https://github.com/onecx/onecx-portal-ui-libs/issues/2085)) ([2035eea](https://github.com/onecx/onecx-portal-ui-libs/commit/2035eeadfe4436ce0acc6cae338f2a7831408889)), closes [onecx/internal-tasks#1875](https://github.com/onecx/internal-tasks/issues/1875)
* run all accelerator tests under Vitest ([#2091](https://github.com/onecx/onecx-portal-ui-libs/issues/2091)) ([857153a](https://github.com/onecx/onecx-portal-ui-libs/commit/857153a7f81cc044ad21f7aa0e83b5ffd63793b7)), closes [onecx/internal-tasks#1876](https://github.com/onecx/internal-tasks/issues/1876)
* run all angular-integration-interface specs under Vitest ([#2102](https://github.com/onecx/onecx-portal-ui-libs/issues/2102)) ([5c744e5](https://github.com/onecx/onecx-portal-ui-libs/commit/5c744e512ce265ca1fe0bf44162adbe453645e96)), closes [onecx/internal-tasks#1897](https://github.com/onecx/internal-tasks/issues/1897)
* run all integration-interface tests under Vitest ([#2092](https://github.com/onecx/onecx-portal-ui-libs/issues/2092)) ([3b07032](https://github.com/onecx/onecx-portal-ui-libs/commit/3b07032756876204b5545fd742f0738fe40ad962)), closes [onecx/internal-tasks#1878](https://github.com/onecx/internal-tasks/issues/1878)
* run all ngrx-integration-interface specs under Vitest ([#2095](https://github.com/onecx/onecx-portal-ui-libs/issues/2095)) ([932203e](https://github.com/onecx/onecx-portal-ui-libs/commit/932203e7c1ab6bf770ece3ec10035c0e155e1020)), closes [onecx/internal-tasks#1893](https://github.com/onecx/internal-tasks/issues/1893)
* run all react-integration-interface specs under Vitest ([#2093](https://github.com/onecx/onecx-portal-ui-libs/issues/2093)) ([f972f61](https://github.com/onecx/onecx-portal-ui-libs/commit/f972f61452c9f1805f5c13da62d8d9cb04d4c4f2)), closes [onecx/internal-tasks#1883](https://github.com/onecx/internal-tasks/issues/1883)
* run react-utils tests with Vitest only ([#2112](https://github.com/onecx/onecx-portal-ui-libs/issues/2112)) ([d59cedf](https://github.com/onecx/onecx-portal-ui-libs/commit/d59cedf74e38d1926654a08c676d1d866b429bea)), closes [onecx/internal-tasks#1889](https://github.com/onecx/internal-tasks/issues/1889)
* run the angular-auth tests under Vitest ([#2081](https://github.com/onecx/onecx-portal-ui-libs/issues/2081)) ([29b1b76](https://github.com/onecx/onecx-portal-ui-libs/commit/29b1b76bed869f75da9d68bf2ead7c8a6202fdb9)), closes [onecx/internal-tasks#1891](https://github.com/onecx/internal-tasks/issues/1891)
* run the angular-linter-rules tests under Vitest ([#2080](https://github.com/onecx/onecx-portal-ui-libs/issues/2080)) ([f79a737](https://github.com/onecx/onecx-portal-ui-libs/commit/f79a737bfbc9b1c91c854f2f69b9fb3b75d61a54)), closes [onecx/internal-tasks#1880](https://github.com/onecx/internal-tasks/issues/1880)
* run the angular-remote-components tests under Vitest ([#2094](https://github.com/onecx/onecx-portal-ui-libs/issues/2094)) ([5bb8a43](https://github.com/onecx/onecx-portal-ui-libs/commit/5bb8a432827e8730af7ad29bca0e9930181babd6)), closes [onecx/internal-tasks#1895](https://github.com/onecx/internal-tasks/issues/1895)
* run the angular-testing tests under Vitest ([#2100](https://github.com/onecx/onecx-portal-ui-libs/issues/2100)) ([8276cf3](https://github.com/onecx/onecx-portal-ui-libs/commit/8276cf305c04749f3d8ee6236a3577501f7abdcd)), closes [onecx/internal-tasks#1910](https://github.com/onecx/internal-tasks/issues/1910)
* run the angular-utils tests under Vitest ([#2109](https://github.com/onecx/onecx-portal-ui-libs/issues/2109)) ([bf205be](https://github.com/onecx/onecx-portal-ui-libs/commit/bf205bee7f05933daf35b81e392c015211d3f943)), closes [onecx/internal-tasks#1901](https://github.com/onecx/internal-tasks/issues/1901)
* run the angular-webcomponents tests under Vitest ([#2083](https://github.com/onecx/onecx-portal-ui-libs/issues/2083)) ([62823c8](https://github.com/onecx/onecx-portal-ui-libs/commit/62823c8f9915294c16390ce3cb9a29e652621b76)), closes [onecx/internal-tasks#1894](https://github.com/onecx/internal-tasks/issues/1894)
* run the build-utils tests under Vitest ([#2086](https://github.com/onecx/onecx-portal-ui-libs/issues/2086)) ([0ccc587](https://github.com/onecx/onecx-portal-ui-libs/commit/0ccc587a72fa393b1df76ba1b53c59f0808e91d0)), closes [onecx/internal-tasks#1879](https://github.com/onecx/internal-tasks/issues/1879)
* run the fifth angular-accelerator specs under Vitest ([#2115](https://github.com/onecx/onecx-portal-ui-libs/issues/2115)) ([2b463ad](https://github.com/onecx/onecx-portal-ui-libs/commit/2b463ade4aecade77d9ef3555765e843b992c8cd)), closes [onecx/internal-tasks#1906](https://github.com/onecx/internal-tasks/issues/1906)
* run the first angular-accelerator specs under Vitest ([#2103](https://github.com/onecx/onecx-portal-ui-libs/issues/2103)) ([7b482a2](https://github.com/onecx/onecx-portal-ui-libs/commit/7b482a2d601721c6ad9f2f51312d127bb3369ae5)), closes [onecx/internal-tasks#1902](https://github.com/onecx/internal-tasks/issues/1902)
* run the first angular-integration-interface specs under Vitest ([#2096](https://github.com/onecx/onecx-portal-ui-libs/issues/2096)) ([3c798b9](https://github.com/onecx/onecx-portal-ui-libs/commit/3c798b905cc0850e996a265a54dc44288b7ddaf7)), closes [onecx/internal-tasks#1896](https://github.com/onecx/internal-tasks/issues/1896)
* run the first angular-utils specs under Vitest ([#2097](https://github.com/onecx/onecx-portal-ui-libs/issues/2097)) ([65e53de](https://github.com/onecx/onecx-portal-ui-libs/commit/65e53de0f103692078a733ad017fe1981bd861e6)), closes [onecx/internal-tasks#1898](https://github.com/onecx/internal-tasks/issues/1898)
* run the first integration-interface specs under Vitest ([#2082](https://github.com/onecx/onecx-portal-ui-libs/issues/2082)) ([a53c016](https://github.com/onecx/onecx-portal-ui-libs/commit/a53c016a34c14f187deb7447eb2db799c2ac84b0)), closes [onecx/internal-tasks#1877](https://github.com/onecx/internal-tasks/issues/1877)
* run the first ngrx-integration-interface specs under Vitest ([#2088](https://github.com/onecx/onecx-portal-ui-libs/issues/2088)) ([4c212c1](https://github.com/onecx/onecx-portal-ui-libs/commit/4c212c10786957335f7449ac8f14972569ff82a0)), closes [onecx/internal-tasks#1892](https://github.com/onecx/internal-tasks/issues/1892)
* run the first react-utils specs under Vitest ([#2087](https://github.com/onecx/onecx-portal-ui-libs/issues/2087)) ([abf0818](https://github.com/onecx/onecx-portal-ui-libs/commit/abf08186cda5eb63a5d20f395cddc5dd22f21505)), closes [onecx/internal-tasks#1885](https://github.com/onecx/internal-tasks/issues/1885)
* run the fourth angular-accelerator specs under Vitest ([#2114](https://github.com/onecx/onecx-portal-ui-libs/issues/2114)) ([7146cd5](https://github.com/onecx/onecx-portal-ui-libs/commit/7146cd54be3dd4b11c539c6cbb09c20dadc7b9cb)), closes [onecx/internal-tasks#1905](https://github.com/onecx/internal-tasks/issues/1905)
* run the fourth react-utils specs under Vitest ([#2111](https://github.com/onecx/onecx-portal-ui-libs/issues/2111)) ([8c88a99](https://github.com/onecx/onecx-portal-ui-libs/commit/8c88a995ca9ad178c5fab0ad46887a13a0bae7c2)), closes [onecx/internal-tasks#1888](https://github.com/onecx/internal-tasks/issues/1888)
* run the ngrx-accelerator tests under Vitest ([#2076](https://github.com/onecx/onecx-portal-ui-libs/issues/2076)) ([3a7322d](https://github.com/onecx/onecx-portal-ui-libs/commit/3a7322d0165cb2dad01a817d0e554815277ad77a)), closes [onecx/internal-tasks#1873](https://github.com/onecx/internal-tasks/issues/1873)
* run the ngrx-linter-rules tests under Vitest ([#2077](https://github.com/onecx/onecx-portal-ui-libs/issues/2077)) ([ab68aa7](https://github.com/onecx/onecx-portal-ui-libs/commit/ab68aa7cfb4b42e42b60d3bf2bd0a41db879ce39)), closes [onecx/internal-tasks#1881](https://github.com/onecx/internal-tasks/issues/1881)
* run the react-auth tests under Vitest ([#2090](https://github.com/onecx/onecx-portal-ui-libs/issues/2090)) ([334f24b](https://github.com/onecx/onecx-portal-ui-libs/commit/334f24b66db1ef263774981759725f1b302764b2)), closes [onecx/internal-tasks#1911](https://github.com/onecx/internal-tasks/issues/1911)
* run the react-remote-components tests under Vitest ([#2078](https://github.com/onecx/onecx-portal-ui-libs/issues/2078)) ([4f72339](https://github.com/onecx/onecx-portal-ui-libs/commit/4f72339b62bd06ad6e669545d34e9d88d0576beb)), closes [onecx/internal-tasks#1884](https://github.com/onecx/internal-tasks/issues/1884)
* run the react-webcomponents tests under Vitest ([#2089](https://github.com/onecx/onecx-portal-ui-libs/issues/2089)) ([5de9944](https://github.com/onecx/onecx-portal-ui-libs/commit/5de9944f98a30e959171e44bb525082b2bf4f67e)), closes [onecx/internal-tasks#1890](https://github.com/onecx/internal-tasks/issues/1890)
* run the second angular-accelerator specs under Vitest ([#2110](https://github.com/onecx/onecx-portal-ui-libs/issues/2110)) ([5efa6e9](https://github.com/onecx/onecx-portal-ui-libs/commit/5efa6e90368ce5584641f55f2e58347ead798a96)), closes [onecx/internal-tasks#1903](https://github.com/onecx/internal-tasks/issues/1903)
* run the second angular-utils specs under Vitest ([#2104](https://github.com/onecx/onecx-portal-ui-libs/issues/2104)) ([e481a58](https://github.com/onecx/onecx-portal-ui-libs/commit/e481a58dbb13bf0627c5a2792bdcfca44a9c9871)), closes [onecx/internal-tasks#1899](https://github.com/onecx/internal-tasks/issues/1899)
* run the second react-utils specs under Vitest ([#2099](https://github.com/onecx/onecx-portal-ui-libs/issues/2099)) ([cd4b9b3](https://github.com/onecx/onecx-portal-ui-libs/commit/cd4b9b319ae98e193fb766af2f4b1c265f26517e)), closes [onecx/internal-tasks#1886](https://github.com/onecx/internal-tasks/issues/1886)
* run the shell-auth and angular-standalone-shell tests under Vitest ([#2098](https://github.com/onecx/onecx-portal-ui-libs/issues/2098)) ([e5b51f3](https://github.com/onecx/onecx-portal-ui-libs/commit/e5b51f3aa6bf2d8849cfa2cabd3bb4c48c9cb2c9)), closes [onecx/internal-tasks#1909](https://github.com/onecx/internal-tasks/issues/1909)
* run the sixth angular-accelerator specs under Vitest ([#2116](https://github.com/onecx/onecx-portal-ui-libs/issues/2116)) ([d4a358f](https://github.com/onecx/onecx-portal-ui-libs/commit/d4a358f41ab64374cab4e533936b5ddc029ac7af)), closes [onecx/internal-tasks#1907](https://github.com/onecx/internal-tasks/issues/1907)
* run the third angular-accelerator specs under Vitest ([#2113](https://github.com/onecx/onecx-portal-ui-libs/issues/2113)) ([e5ac4f3](https://github.com/onecx/onecx-portal-ui-libs/commit/e5ac4f3f4a473956e505534f98504e8df2a27771)), closes [onecx/internal-tasks#1904](https://github.com/onecx/internal-tasks/issues/1904)
* run the third angular-utils specs under Vitest ([#2108](https://github.com/onecx/onecx-portal-ui-libs/issues/2108)) ([d5d6070](https://github.com/onecx/onecx-portal-ui-libs/commit/d5d6070a6e7f4b0b68b9fc9ce37f6db595270aff)), closes [onecx/internal-tasks#1900](https://github.com/onecx/internal-tasks/issues/1900)
* run the third react-utils specs under Vitest ([#2107](https://github.com/onecx/onecx-portal-ui-libs/issues/2107)) ([9a6ebab](https://github.com/onecx/onecx-portal-ui-libs/commit/9a6ebab59b130607a19612a3393907f6ef391974)), closes [onecx/internal-tasks#1887](https://github.com/onecx/internal-tasks/issues/1887)
* switch angular-accelerator tests to Vitest ([#2117](https://github.com/onecx/onecx-portal-ui-libs/issues/2117)) ([e77d08b](https://github.com/onecx/onecx-portal-ui-libs/commit/e77d08b2630d0e380a8c9299e860196c2cf20eb0)), closes [onecx/internal-tasks#1908](https://github.com/onecx/internal-tasks/issues/1908)
* **test:** implement constructed mocks with function instead of arrows ([#2072](https://github.com/onecx/onecx-portal-ui-libs/issues/2072)) ([8189403](https://github.com/onecx/onecx-portal-ui-libs/commit/8189403f9ff7a2a21e26f08a3d2b40bd01dfce2d))
* **test:** replace done callbacks with async/await ([#2071](https://github.com/onecx/onecx-portal-ui-libs/issues/2071)) ([e59a573](https://github.com/onecx/onecx-portal-ui-libs/commit/e59a57399cf4539eb3205cd72118ea82413dc713))

### Refactoring

* implement issue [#1989](https://github.com/onecx/onecx-portal-ui-libs/issues/1989) - Refactor data-list-grid template and action-menu complexity ([#2049](https://github.com/onecx/onecx-portal-ui-libs/issues/2049)) ([4250232](https://github.com/onecx/onecx-portal-ui-libs/commit/425023254077f4eebff04cc16195e243aec12867))

## [9.6.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.5.1...v9.6.0) (2026-12-28)

### Features

* **a11y:** keyboard-operable diagram legend, chart heading and contrast-safe palette ([#2069](https://github.com/onecx/onecx-portal-ui-libs/issues/2069)) ([503fcc5](https://github.com/onecx/onecx-portal-ui-libs/commit/503fcc5261bae26dff7394e1d993b0479ed210cb))
* **angular-linter-rules:** add a testing config with rules for test files ([#2067](https://github.com/onecx/onecx-portal-ui-libs/issues/2067)) ([c5996ae](https://github.com/onecx/onecx-portal-ui-libs/commit/c5996ae088643fe69944045e3bc73fdc80831e68))
* implement issue [#149](https://github.com/onecx/onecx-portal-ui-libs/issues/149) - Create fragment-specific utils in ngrx-accelerator ([#1825](https://github.com/onecx/onecx-portal-ui-libs/issues/1825)) ([a2ae5d4](https://github.com/onecx/onecx-portal-ui-libs/commit/a2ae5d45dbc81547aabb30d4b613e2ed0c96ab6c))

### Bug Fixes

* **a11y:** a11y test baseline: axe helper, user-event, lint warnings ([#1907](https://github.com/onecx/onecx-portal-ui-libs/issues/1907)) ([3b5778e](https://github.com/onecx/onecx-portal-ui-libs/commit/3b5778e7605e3561030ad25e6d643167f94d5e85))
* **a11y:** Accessible active step in lifecycle component ([#1887](https://github.com/onecx/onecx-portal-ui-libs/issues/1887)) ([2d09f4e](https://github.com/onecx/onecx-portal-ui-libs/commit/2d09f4e9ec0fbaea2e1bf6e687c2ba4e4e14aa09))
* **a11y:** accessible form field validation pattern ([#1895](https://github.com/onecx/onecx-portal-ui-libs/issues/1895)) ([f03b1db](https://github.com/onecx/onecx-portal-ui-libs/commit/f03b1db98179d52ce33abe668eddad997e7929c5))
* **a11y:** Consent withdraw control as a real button ([#1892](https://github.com/onecx/onecx-portal-ui-libs/issues/1892)) ([6e0cc50](https://github.com/onecx/onecx-portal-ui-libs/commit/6e0cc508d5521019ec93fe276f535061dadd5d36))
* **a11y:** filter chips as native buttons with unique names, focus handling ([#1882](https://github.com/onecx/onecx-portal-ui-libs/issues/1882)) ([5562864](https://github.com/onecx/onecx-portal-ui-libs/commit/55628647d7ae8055fd831389dfc171b924ae999f))
* **a11y:** Name row selection checkboxes after the row label ([#1886](https://github.com/onecx/onecx-portal-ui-libs/issues/1886)) ([eb1447a](https://github.com/onecx/onecx-portal-ui-libs/commit/eb1447a2aeb20cbc23907026b13756c1d7aee446))
* **a11y:** popup trigger semantics on the focusable button (haspopup, expanded, controls) ([#1903](https://github.com/onecx/onecx-portal-ui-libs/issues/1903)) ([7c93df9](https://github.com/onecx/onecx-portal-ui-libs/commit/7c93df9484a9a319f9547375f31c80c416d321bb))
* **a11y:** Row action buttons: names with row context, no empty names, unique ([#1905](https://github.com/onecx/onecx-portal-ui-libs/issues/1905)) ([c77c9f5](https://github.com/onecx/onecx-portal-ui-libs/commit/c77c9f594fec46d713797e3550d0d2e60e38ec0e))
* **a11y:** scope component element ids per instance ([#1880](https://github.com/onecx/onecx-portal-ui-libs/issues/1880)) ([84fb05e](https://github.com/onecx/onecx-portal-ui-libs/commit/84fb05e878e5a658c1c0ff7361636c01a4ab5318))
* **a11y:** table header sort/filter triggers 24px target, visible focus ring, named column filters ([#1885](https://github.com/onecx/onecx-portal-ui-libs/issues/1885)) ([deaa81a](https://github.com/onecx/onecx-portal-ui-libs/commit/deaa81a9b2c1e02bd94bb30dd872cad46ef617b9))
* **a11y:** theme contrast guard for optimus theme utilities ([#1897](https://github.com/onecx/onecx-portal-ui-libs/issues/1897)) ([23c6a73](https://github.com/onecx/onecx-portal-ui-libs/commit/23c6a730db3d5af68ffb415d7980bc8a8cdbd030))
* implement issue [#1454](https://github.com/onecx/onecx-portal-ui-libs/issues/1454) - Quote CSV fields that contain double quotes ([#2066](https://github.com/onecx/onecx-portal-ui-libs/issues/2066)) ([aab4b89](https://github.com/onecx/onecx-portal-ui-libs/commit/aab4b8996e31626721adcf1cca7dffff05108c79))
* implement issue [#1458](https://github.com/onecx/onecx-portal-ui-libs/issues/1458) - Return no filters when limit is called with amount zero and reverse ([#2064](https://github.com/onecx/onecx-portal-ui-libs/issues/2064)) ([be6472a](https://github.com/onecx/onecx-portal-ui-libs/commit/be6472a71a48bf7d0d4aa749019034a8464bbf88))
* implement issue [#1465](https://github.com/onecx/onecx-portal-ui-libs/issues/1465) - Let mergeDeep take an object source value over a primitive or null target ([#2065](https://github.com/onecx/onecx-portal-ui-libs/issues/2065)) ([aaee7c5](https://github.com/onecx/onecx-portal-ui-libs/commit/aaee7c5da4f34443a0fe625eec97990c3f05ab53))
* implement issue [#1467](https://github.com/onecx/onecx-portal-ui-libs/issues/1467) - Return an empty translation object when no translation paths are provided ([#2062](https://github.com/onecx/onecx-portal-ui-libs/issues/2062)) ([25e0fdb](https://github.com/onecx/onecx-portal-ui-libs/commit/25e0fdb4838b6a3651a43199ba702921112aef28))
* implement issue [#1473](https://github.com/onecx/onecx-portal-ui-libs/issues/1473) - Keep the constructor property of DynamicLocaleId ([#2063](https://github.com/onecx/onecx-portal-ui-libs/issues/2063)) ([02c9034](https://github.com/onecx/onecx-portal-ui-libs/commit/02c9034a64a230b5a2a05277d9e84e02f2ca317c))
* implement issue [#1484](https://github.com/onecx/onecx-portal-ui-libs/issues/1484) - Allow CustomUseStyle.use to be called without options ([#2023](https://github.com/onecx/onecx-portal-ui-libs/issues/2023)) ([12ed3dc](https://github.com/onecx/onecx-portal-ui-libs/commit/12ed3dc4a6664c28cb77475237c87be2b87283c2))
* implement issue [#1502](https://github.com/onecx/onecx-portal-ui-libs/issues/1502) - Decode stored refresh token as base64url on shell start ([#2019](https://github.com/onecx/onecx-portal-ui-libs/issues/2019)) ([74ae23c](https://github.com/onecx/onecx-portal-ui-libs/commit/74ae23c3c1152063b00c6e932d4baf2b108afb2d))
* implement issue [#1504](https://github.com/onecx/onecx-portal-ui-libs/issues/1504) - Omit the Authorization header when no access token exists ([#2005](https://github.com/onecx/onecx-portal-ui-libs/issues/2005)) ([26a64c9](https://github.com/onecx/onecx-portal-ui-libs/commit/26a64c9ac784b99b236edc014664e54ce9ec15cb))
* implement issue [#1505](https://github.com/onecx/onecx-portal-ui-libs/issues/1505) - Build the silent SSO URL from the document base URI ([#2012](https://github.com/onecx/onecx-portal-ui-libs/issues/2012)) ([32ba161](https://github.com/onecx/onecx-portal-ui-libs/commit/32ba1614055709ba1fefca97c07cfe92d4397723))
* implement issue [#1506](https://github.com/onecx/onecx-portal-ui-libs/issues/1506) - Trigger only one login redirect when Keycloak init fails ([#2018](https://github.com/onecx/onecx-portal-ui-libs/issues/2018)) ([3abed94](https://github.com/onecx/onecx-portal-ui-libs/commit/3abed94a6561bd9ab271169092372a7bc7fde134))
* implement issue [#1514](https://github.com/onecx/onecx-portal-ui-libs/issues/1514) - Clear gatherer and settle pending checks when GuardsGatherer deactivates ([#2014](https://github.com/onecx/onecx-portal-ui-libs/issues/2014)) ([36f092d](https://github.com/onecx/onecx-portal-ui-libs/commit/36f092db449fa6c3b72fb594b1bba58a63123a41))

### Chores

* **deps:** update vulnerable workspace dependencies ([#1973](https://github.com/onecx/onecx-portal-ui-libs/issues/1973)) ([2e91141](https://github.com/onecx/onecx-portal-ui-libs/commit/2e91141b3c54692cf4cb5244c81c8081e000bddc))

## [9.5.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.5.0...v9.5.1) (2026-12-10)

### Bug Fixes

* **a11y:** Loading indicator exposes busy state and announces changes ([#1889](https://github.com/onecx/onecx-portal-ui-libs/issues/1889)) ([b058128](https://github.com/onecx/onecx-portal-ui-libs/commit/b0581286afd72cc00c4cbdd5a9f3d240c748b1fb)), closes [onecx/internal-tasks#1117](https://github.com/onecx/internal-tasks/issues/1117)
* **a11y:** set html lang for standalone shell apps ([#1900](https://github.com/onecx/onecx-portal-ui-libs/issues/1900)) ([c080aec](https://github.com/onecx/onecx-portal-ui-libs/commit/c080aec0b73b4ec7a950e6538e1460625dcf7d55))
* implement issue [#1360](https://github.com/onecx/onecx-portal-ui-libs/issues/1360) - bug(react-integration-interface): PortalMessage, RemoteComponents and ImageRepository providers destroy their live instance under React StrictMode ([#2007](https://github.com/onecx/onecx-portal-ui-libs/issues/2007)) ([ac63c56](https://github.com/onecx/onecx-portal-ui-libs/commit/ac63c56a7c66bc891628e77c0bffe60d0fe25f75))
* implement issue [#1499](https://github.com/onecx/onecx-portal-ui-libs/issues/1499) - Group by count diagram: wire dataSelected and forward customLegends ([#2004](https://github.com/onecx/onecx-portal-ui-libs/issues/2004)) ([f9e8870](https://github.com/onecx/onecx-portal-ui-libs/commit/f9e8870a8a84a11385733012051edbe632c66918))
* renaming IconService.requestIcon to requestIconClass ([#2052](https://github.com/onecx/onecx-portal-ui-libs/issues/2052)) ([734e084](https://github.com/onecx/onecx-portal-ui-libs/commit/734e084009049a41b58ea9724e09c63efdef7fa4))

## [9.5.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.4.0...v9.5.0) (2026-12-08)

### Features

* let microfrontends hand their document title to the shell ([#2032](https://github.com/onecx/onecx-portal-ui-libs/issues/2032)) ([540ab96](https://github.com/onecx/onecx-portal-ui-libs/commit/540ab96e5a76f56a7c6d2d0ba67985d00cb001bd))
* lint the libs with our own linter rules and gate new code in pre-commit ([#2020](https://github.com/onecx/onecx-portal-ui-libs/issues/2020)) ([6238e92](https://github.com/onecx/onecx-portal-ui-libs/commit/6238e9200783fe9b11a6f442e5640685515f36ab))

### Bug Fixes

* **a11y:** breadcrumb native semantics instead of DOM patching ([#1904](https://github.com/onecx/onecx-portal-ui-libs/issues/1904)) ([898fad2](https://github.com/onecx/onecx-portal-ui-libs/commit/898fad2c81325b473476a3d1169886d73567cbaa)), closes [onecx/internal-tasks#1103](https://github.com/onecx/internal-tasks/issues/1103) [onecx/internal-tasks#1115](https://github.com/onecx/internal-tasks/issues/1115)
* **a11y:** first breadcrumb uses the application display name ([#1894](https://github.com/onecx/onecx-portal-ui-libs/issues/1894)) ([8103ca7](https://github.com/onecx/onecx-portal-ui-libs/commit/8103ca7a7c41db5f77d6a7091a2b8d42f9c502ca)), closes [onecx/internal-tasks#1103](https://github.com/onecx/internal-tasks/issues/1103) [onecx/internal-tasks#1115](https://github.com/onecx/internal-tasks/issues/1115) [onecx/internal-tasks#1074](https://github.com/onecx/internal-tasks/issues/1074)
* **a11y:** focus ring tokens (2px ring, contrast-checked, inverse token) ([#1909](https://github.com/onecx/onecx-portal-ui-libs/issues/1909)) ([8fdfaaf](https://github.com/onecx/onecx-portal-ui-libs/commit/8fdfaaf330a999b095620e55b2e337e832cc8adc)), closes [onecx/internal-tasks#1070](https://github.com/onecx/internal-tasks/issues/1070)
* **a11y:** form field border contrast below 3:1 (WCAG 1.4.11) ([#1910](https://github.com/onecx/onecx-portal-ui-libs/issues/1910)) ([8e13d71](https://github.com/onecx/onecx-portal-ui-libs/commit/8e13d711a9a809b796a94976481a5c683b484215)), closes [#f7f7f7](https://github.com/onecx/onecx-portal-ui-libs/issues/f7f7f7) [onecx/internal-tasks#1120](https://github.com/onecx/internal-tasks/issues/1120)
* **a11y:** heading semantics for library titles, error and unauthorized views ([#1906](https://github.com/onecx/onecx-portal-ui-libs/issues/1906)) ([4c49327](https://github.com/onecx/onecx-portal-ui-libs/commit/4c493271ed871d869761bcc8ee8b8b9e4c2dd10d)), closes [onecx/internal-tasks#1116](https://github.com/onecx/internal-tasks/issues/1116)
* **a11y:** page-header action, figure, subheader and object-detail names ([#1908](https://github.com/onecx/onecx-portal-ui-libs/issues/1908)) ([715c6bb](https://github.com/onecx/onecx-portal-ui-libs/commit/715c6bbc802dd4404c2c38dc6e93c8f09e7587a6)), closes [onecx/internal-tasks#1103](https://github.com/onecx/internal-tasks/issues/1103)
* **a11y:** React theme: visible, contrast-checked focus ring and input borders ([#1901](https://github.com/onecx/onecx-portal-ui-libs/issues/1901)) ([741bec7](https://github.com/onecx/onecx-portal-ui-libs/commit/741bec7541ccf8f9cbbeabc97d514af68bc2202d)), closes [onecx/internal-tasks#1070](https://github.com/onecx/internal-tasks/issues/1070) [#274b5f](https://github.com/onecx/onecx-portal-ui-libs/issues/274b5f) [onecx/internal-tasks#1121](https://github.com/onecx/internal-tasks/issues/1121)
* **a11y:** Reflow data list grid and column selector at 320px ([#1890](https://github.com/onecx/onecx-portal-ui-libs/issues/1890)) ([6c92fb1](https://github.com/onecx/onecx-portal-ui-libs/commit/6c92fb11e04ee5d03e8a49c6d950a6f5954b94ec)), closes [onecx/internal-tasks#1113](https://github.com/onecx/internal-tasks/issues/1113)
* **a11y:** Respect prefers-reduced-motion in library animations ([#1893](https://github.com/onecx/onecx-portal-ui-libs/issues/1893)) ([6c57e2c](https://github.com/onecx/onecx-portal-ui-libs/commit/6c57e2c4f770cebeb043c33661130e1f6a1b449b)), closes [onecx/internal-tasks#1123](https://github.com/onecx/internal-tasks/issues/1123)
* **a11y:** sortable table headers expose sort state and a single tab stop ([#1899](https://github.com/onecx/onecx-portal-ui-libs/issues/1899)) ([edd6364](https://github.com/onecx/onecx-portal-ui-libs/commit/edd6364f14d856885d689ac278729e14505c7e24)), closes [onecx/internal-tasks#1108](https://github.com/onecx/internal-tasks/issues/1108)
* **a11y:** tooltips are keyboard accessible and stay while focused ([#1898](https://github.com/onecx/onecx-portal-ui-libs/issues/1898)) ([54448b2](https://github.com/onecx/onecx-portal-ui-libs/commit/54448b2033216f643b16a392fcd5638a1817586a)), closes [onecx/internal-tasks#1103](https://github.com/onecx/internal-tasks/issues/1103) [onecx/internal-tasks#1104](https://github.com/onecx/internal-tasks/issues/1104) [#1104](https://github.com/onecx/onecx-portal-ui-libs/issues/1104) [#1104](https://github.com/onecx/onecx-portal-ui-libs/issues/1104)
* **a11y:** Translate and align accessible names of data components ([#1891](https://github.com/onecx/onecx-portal-ui-libs/issues/1891)) ([94da675](https://github.com/onecx/onecx-portal-ui-libs/commit/94da675dac4288d5bbf8e1d66c4ba81fdbdf49e3)), closes [onecx/internal-tasks#1112](https://github.com/onecx/internal-tasks/issues/1112)
* **accelerator:** ignore window messages without topic data ([#2033](https://github.com/onecx/onecx-portal-ui-libs/issues/2033)) ([ac7a886](https://github.com/onecx/onecx-portal-ui-libs/commit/ac7a8860e56403afbcb898d26440f422981b3d0b))
* add width and height on IconCache ([#2048](https://github.com/onecx/onecx-portal-ui-libs/issues/2048)) ([7175586](https://github.com/onecx/onecx-portal-ui-libs/commit/7175586e71e79492f9602b8a886b008d520968dc))
* **ci:** align AI reviews with service-account setup ([#2035](https://github.com/onecx/onecx-portal-ui-libs/issues/2035)) ([6bd1722](https://github.com/onecx/onecx-portal-ui-libs/commit/6bd17221569e04b6d0c21969feffce9c8900adfa))
* do not throw when sorting an empty translation-key column ([#2002](https://github.com/onecx/onecx-portal-ui-libs/issues/2002)) ([40a3318](https://github.com/onecx/onecx-portal-ui-libs/commit/40a33184d4a6f88c2009be6344801494aea1b399))
* **idv:** expose selectedGroupKey via getter for slot input ([#2028](https://github.com/onecx/onecx-portal-ui-libs/issues/2028)) ([a29281a](https://github.com/onecx/onecx-portal-ui-libs/commit/a29281a5a58aab1cb5404260cd9f3e1bb949e887))
* implement [#1482](https://github.com/onecx/onecx-portal-ui-libs/issues/1482) - Release the subscription of NavigatedEventStoreConnectorService on destroy ([#2027](https://github.com/onecx/onecx-portal-ui-libs/issues/2027)) ([2bb9297](https://github.com/onecx/onecx-portal-ui-libs/commit/2bb929713b7421a54f02d48e897aed42f348285d))
* implement issue [#1459](https://github.com/onecx/onecx-portal-ui-libs/issues/1459) - Treat the keyword in removeKeyword as literal text ([#2038](https://github.com/onecx/onecx-portal-ui-libs/issues/2038)) ([daa1b6d](https://github.com/onecx/onecx-portal-ui-libs/commit/daa1b6d7dfb787ffb0745446fea72f508c55e793))
* implement issue [#1460](https://github.com/onecx/onecx-portal-ui-libs/issues/1460) - Detect absolute logo URLs by scheme in createLogoUrl ([#2040](https://github.com/onecx/onecx-portal-ui-libs/issues/2040)) ([2d10c22](https://github.com/onecx/onecx-portal-ui-libs/commit/2d10c22e070ec57a322944e23758a41baae09382))
* implement issue [#1480](https://github.com/onecx/onecx-portal-ui-libs/issues/1480) - Publish a new config object in ConfigurationService.setProperty ([#2034](https://github.com/onecx/onecx-portal-ui-libs/issues/2034)) ([8772c5f](https://github.com/onecx/onecx-portal-ui-libs/commit/8772c5fed07f93b557569af9c880f1e2ca1e1937))
* implement issue [#1489](https://github.com/onecx/onecx-portal-ui-libs/issues/1489) - Data table: default name replaces every non-alphanumeric URL character ([#2024](https://github.com/onecx/onecx-portal-ui-libs/issues/2024)) ([3b54765](https://github.com/onecx/onecx-portal-ui-libs/commit/3b54765beed36181b5099f8c148a6760155885c9))
* implement issue [#1495](https://github.com/onecx/onecx-portal-ui-libs/issues/1495) - Custom group selector: apply the aria-label inputs of save and cancel ([#2017](https://github.com/onecx/onecx-portal-ui-libs/issues/2017)) ([0e3cc2a](https://github.com/onecx/onecx-portal-ui-libs/commit/0e3cc2a97bf9a48c9ebb69aa781fee85a3bd9dce))
* keep one element loader during loading ([#2000](https://github.com/onecx/onecx-portal-ui-libs/issues/2000)) ([90685c7](https://github.com/onecx/onecx-portal-ui-libs/commit/90685c7276a39846651ec0fee30a4397c1804b85))
* **ngrx:** dispatch configChanged on every configuration change ([#2029](https://github.com/onecx/onecx-portal-ui-libs/issues/2029)) ([ddbf839](https://github.com/onecx/onecx-portal-ui-libs/commit/ddbf839c69b8cb08339fcaf98ce66ca84b4a0af7))
* **portal-page:** show permission name in missing-permission text ([#2021](https://github.com/onecx/onecx-portal-ui-libs/issues/2021)) ([e8941ca](https://github.com/onecx/onecx-portal-ui-libs/commit/e8941cad6961defe149d2704552f7fb4de0f6e33))
* **react-auth:** rethrow reason-less and non-Error token update failures ([#2016](https://github.com/onecx/onecx-portal-ui-libs/issues/2016)) ([3dbc7f1](https://github.com/onecx/onecx-portal-ui-libs/commit/3dbc7f15560197f808871c3a2af43f3d93b1b337))
* release PortalDialogService navigation subscriptions on destroy ([#2039](https://github.com/onecx/onecx-portal-ui-libs/issues/2039)) ([ffe7122](https://github.com/onecx/onecx-portal-ui-libs/commit/ffe7122ba2d99a2a3175e5b4f40e386bc6520ad3))
* show the active group in the column group dropdown ([#1997](https://github.com/onecx/onecx-portal-ui-libs/issues/1997)) ([15492fe](https://github.com/onecx/onecx-portal-ui-libs/commit/15492fe60ca748b98a80452ae3cb313c7a3c876e))
* strip only the app- prefix when naming theme CSS variables ([#2015](https://github.com/onecx/onecx-portal-ui-libs/issues/2015)) ([afd8bf4](https://github.com/onecx/onecx-portal-ui-libs/commit/afd8bf42ceaa5bfdb1b40adc1736a4e2d2c8c90c))
* timeago pipe returns empty string for invalid dates ([#2022](https://github.com/onecx/onecx-portal-ui-libs/issues/2022)) ([4be356f](https://github.com/onecx/onecx-portal-ui-libs/commit/4be356f71073050cfe90466afeae00639c8a8170))

### Refactoring

* **data-table:** extract column template selection into helpers ([#2044](https://github.com/onecx/onecx-portal-ui-libs/issues/2044)) ([8a63aac](https://github.com/onecx/onecx-portal-ui-libs/commit/8a63aaca8e375ec25afd0dec97d49fe4884804aa))
* implement issue [#1328](https://github.com/onecx/onecx-portal-ui-libs/issues/1328) - Reduce event-forwarding complexity in InteractiveDataView ([#2001](https://github.com/onecx/onecx-portal-ui-libs/issues/2001)) ([e884e50](https://github.com/onecx/onecx-portal-ui-libs/commit/e884e50f3a81c178e9dcb5b1f1bfc2446e4c219d))

## [9.4.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.3.0...v9.4.0) (2026-11-23)

### Features

* **ci:** add automatic and manual AI pull request reviews ([#1990](https://github.com/onecx/onecx-portal-ui-libs/issues/1990)) ([bbc5340](https://github.com/onecx/onecx-portal-ui-libs/commit/bbc5340030bb805b0ff3c0e18bfafda127397a80))

### Bug Fixes

* **a11y:** dialog accessible name, description and named close button ([#1902](https://github.com/onecx/onecx-portal-ui-libs/issues/1902)) ([42b6c57](https://github.com/onecx/onecx-portal-ui-libs/commit/42b6c57e4f9cadf1c6f19bfdca3aed244c73926a)), closes [onecx/internal-tasks#1099](https://github.com/onecx/internal-tasks/issues/1099) [onecx/internal-tasks#1100](https://github.com/onecx/internal-tasks/issues/1100)
* **a11y:** dialogs move focus inside and restore it to the opener on close ([#1912](https://github.com/onecx/onecx-portal-ui-libs/issues/1912)) ([a68b547](https://github.com/onecx/onecx-portal-ui-libs/commit/a68b5476ef3c35137ef1b6e29c4310afcd2d77b9)), closes [onecx/internal-tasks#1099](https://github.com/onecx/internal-tasks/issues/1099)
* **a11y:** Reflow dialog header, content and footer at 320x256 ([#1888](https://github.com/onecx/onecx-portal-ui-libs/issues/1888)) ([7ed08c4](https://github.com/onecx/onecx-portal-ui-libs/commit/7ed08c47204176afda0bd4fd382cc4502ed7c8ac)), closes [onecx/internal-tasks#1114](https://github.com/onecx/internal-tasks/issues/1114)
* Add shared pre-commit QA hooks to onecx-portal-ui-libs ([#1976](https://github.com/onecx/onecx-portal-ui-libs/issues/1976)) ([6cad4bc](https://github.com/onecx/onecx-portal-ui-libs/commit/6cad4bc75434478699d273bd2cdc49c71a090f52))
* **angular-accelerator:** disable autofocus in custom-group-column-selector ([#1931](https://github.com/onecx/onecx-portal-ui-libs/issues/1931)) ([17c0bd4](https://github.com/onecx/onecx-portal-ui-libs/commit/17c0bd44b49b1b498ad0501a42cd6aa11ac79d58)), closes [onecx/internal-tasks#515](https://github.com/onecx/internal-tasks/issues/515)
* **angular-accelerator:** disable autofocus on p-selectbutton in data-layout-selection ([#1932](https://github.com/onecx/onecx-portal-ui-libs/issues/1932)) ([bd46747](https://github.com/onecx/onecx-portal-ui-libs/commit/bd46747390ba38beeafd57daecc91f9f35b07d17)), closes [onecx/internal-tasks#517](https://github.com/onecx/internal-tasks/issues/517)
* **angular-accelerator:** disable autofocus on table checkboxes in data-table ([#1933](https://github.com/onecx/onecx-portal-ui-libs/issues/1933)) ([cd813a1](https://github.com/onecx/onecx-portal-ui-libs/commit/cd813a106f40b0275e435e1e7b2b888a0eeeaed4)), closes [onecx/internal-tasks#518](https://github.com/onecx/internal-tasks/issues/518)
* **angular-accelerator:** show data table filter tooltip above the icon ([#1980](https://github.com/onecx/onecx-portal-ui-libs/issues/1980)) ([8485de5](https://github.com/onecx/onecx-portal-ui-libs/commit/8485de598654a1dddcd5751aeccf16897a03dd7d))
* **angular-utils:** keep guard redirects in every guard mode ([#2008](https://github.com/onecx/onecx-portal-ui-libs/issues/2008)) ([a1d906e](https://github.com/onecx/onecx-portal-ui-libs/commit/a1d906e24d83d13a19abe93fef96c145aa810db2))
* **ci:** dispatch AI reviews with the PR author's own token ([#1994](https://github.com/onecx/onecx-portal-ui-libs/issues/1994)) ([a7294c2](https://github.com/onecx/onecx-portal-ui-libs/commit/a7294c23e6ecb7e918e928e281962c61d5085bba))
* **ci:** load AI review automation from main for all PR targets ([#1992](https://github.com/onecx/onecx-portal-ui-libs/issues/1992)) ([ee269fe](https://github.com/onecx/onecx-portal-ui-libs/commit/ee269fe3a5d0a855ed44d66f7a80efd72ebb0cd8))
* **ci:** verify author access when association hides team membership ([#1991](https://github.com/onecx/onecx-portal-ui-libs/issues/1991)) ([b860d69](https://github.com/onecx/onecx-portal-ui-libs/commit/b860d6944aa8be73567d5cc4d88270e1ec83873e))
* data table filter icon tooltip ([#1961](https://github.com/onecx/onecx-portal-ui-libs/issues/1961)) ([6501f40](https://github.com/onecx/onecx-portal-ui-libs/commit/6501f4055060b544e5b3a567b4dcc3c45349084d))
* **data-table:** translate selected translation_key filter when its rows are absent ([#1822](https://github.com/onecx/onecx-portal-ui-libs/issues/1822)) ([49be8d2](https://github.com/onecx/onecx-portal-ui-libs/commit/49be8d2edaa2813243db158e91dc6ac2946e5b38)), closes [#1819](https://github.com/onecx/onecx-portal-ui-libs/issues/1819) [onecx/onecx-portal-ui-libs#1819](https://github.com/onecx/onecx-portal-ui-libs/issues/1819)
* implement issue [#714](https://github.com/onecx/onecx-portal-ui-libs/issues/714) - Filter action (icon) not accessible via TAB ([#1826](https://github.com/onecx/onecx-portal-ui-libs/issues/1826)) ([49d641b](https://github.com/onecx/onecx-portal-ui-libs/commit/49d641b986742c91c60a63fc7aa2887423421b12))
* make the pre-commit gates work for new code ([#1996](https://github.com/onecx/onecx-portal-ui-libs/issues/1996)) ([4a07d59](https://github.com/onecx/onecx-portal-ui-libs/commit/4a07d599e99baa4f7ad285eb13553715245509c6))
* use a branch analysis instead of a synthetic pull request in sonar:staged ([#2009](https://github.com/onecx/onecx-portal-ui-libs/issues/2009)) ([719db1b](https://github.com/onecx/onecx-portal-ui-libs/commit/719db1b3d04036b107c3e906160f78727a53c872))

### Chores

* **deps-dev:** bump jest-environment-jsdom from 30.4.1 to 30.5.2 ([#1831](https://github.com/onecx/onecx-portal-ui-libs/issues/1831)) ([d8398c1](https://github.com/onecx/onecx-portal-ui-libs/commit/d8398c19bdf087c09284af5e1c4efd9fe2e6497c))
* **deps-dev:** bump jest-environment-node from 30.4.1 to 30.5.2 ([#1975](https://github.com/onecx/onecx-portal-ui-libs/issues/1975)) ([355bca9](https://github.com/onecx/onecx-portal-ui-libs/commit/355bca9794143bcfc045026afa61360f87d8cba7))
* **deps-dev:** bump postcss-import from 16.1.1 to 16.2.0 ([#1833](https://github.com/onecx/onecx-portal-ui-libs/issues/1833)) ([5612080](https://github.com/onecx/onecx-portal-ui-libs/commit/56120805455a42ecc8499631f0bc65ceda63c226))
* **deps:** bump zod from 4.4.3 to 4.6.7 ([#1835](https://github.com/onecx/onecx-portal-ui-libs/issues/1835)) ([87783f4](https://github.com/onecx/onecx-portal-ui-libs/commit/87783f46b53ea767d42df2246e4cf2b260c1f372))
* disable dependabot version update PRs ([#1988](https://github.com/onecx/onecx-portal-ui-libs/issues/1988)) ([785c911](https://github.com/onecx/onecx-portal-ui-libs/commit/785c911c07f9e6025e7237a1b72970247f36f498))

## [9.3.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.2.0...v9.3.0) (2026-11-13)

### Features

* Add pre-commit component verification skill ([#1959](https://github.com/onecx/onecx-portal-ui-libs/issues/1959)) ([95b8e13](https://github.com/onecx/onecx-portal-ui-libs/commit/95b8e13c5b9c9de15c036193aabcaa4cb1020196))

### Bug Fixes

* **a11y:** one results announcement per search, filter or sort, none at load ([#1883](https://github.com/onecx/onecx-portal-ui-libs/issues/1883)) ([c68fc8f](https://github.com/onecx/onecx-portal-ui-libs/commit/c68fc8f74f86eb33d1fcd83f2c3e305849cbed40)), closes [onecx/internal-tasks#1094](https://github.com/onecx/internal-tasks/issues/1094) [onecx/internal-tasks#1111](https://github.com/onecx/internal-tasks/issues/1111)
* **a11y:** table, list and grid semantics in data table and data list grid ([#1896](https://github.com/onecx/onecx-portal-ui-libs/issues/1896)) ([d329cb7](https://github.com/onecx/onecx-portal-ui-libs/commit/d329cb70c78a1ef85f23fd69b4285e748ef4b06a)), closes [onecx/internal-tasks#1098](https://github.com/onecx/internal-tasks/issues/1098)
* **angular-accelerator:** disable autofocus on p-select in column-group-selection ([#1927](https://github.com/onecx/onecx-portal-ui-libs/issues/1927)) ([87282e7](https://github.com/onecx/onecx-portal-ui-libs/commit/87282e71a8e2edbfffa8b1b48e3a7ba93727f388)), closes [onecx/internal-tasks#511](https://github.com/onecx/internal-tasks/issues/511) [onecx/internal-tasks#512](https://github.com/onecx/internal-tasks/issues/512)
* **angular-accelerator:** disable autofocus on p-select in data-list-grid-sorting ([#1929](https://github.com/onecx/onecx-portal-ui-libs/issues/1929)) ([b0bc41f](https://github.com/onecx/onecx-portal-ui-libs/commit/b0bc41f41e627449c44e42d1d0cbb470cc3247b0)), closes [onecx/internal-tasks#513](https://github.com/onecx/internal-tasks/issues/513)
* **angular-accelerator:** report the search fields to the search config slot (v9) ([#1971](https://github.com/onecx/onecx-portal-ui-libs/issues/1971)) ([0e741aa](https://github.com/onecx/onecx-portal-ui-libs/commit/0e741aaa6dfc69b8c07405c6b803c518ef4b3758))
* fix data-table header spacing + overflow ([#1972](https://github.com/onecx/onecx-portal-ui-libs/issues/1972)) ([79fb996](https://github.com/onecx/onecx-portal-ui-libs/commit/79fb99627eb5016fde0cb5b22676177e9b657a42))
* make OcxTooltipDirective host cursor configurable (v9) ([#1942](https://github.com/onecx/onecx-portal-ui-libs/issues/1942)) ([5997529](https://github.com/onecx/onecx-portal-ui-libs/commit/5997529267f286b6c98d7ce8a32ea2b6bc0e8458)), closes [onecx/internal-tasks#1266](https://github.com/onecx/internal-tasks/issues/1266)

### Chores

* configure repository lint and fix stylesheet violations ([#1960](https://github.com/onecx/onecx-portal-ui-libs/issues/1960)) ([a7b75aa](https://github.com/onecx/onecx-portal-ui-libs/commit/a7b75aaa9ca15ad947d17ee49168a346adfa5405))

## [9.2.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.1.0...v9.2.0) (2026-11-06)

### Features

* move tailwind angular 22 app plugins to build-utils ([#1952](https://github.com/onecx/onecx-portal-ui-libs/issues/1952)) ([371b17e](https://github.com/onecx/onecx-portal-ui-libs/commit/371b17ed7dc0bc6d11847cf0cd30d6413ee592e8))

### Bug Fixes

* **angular-accelerator:** disable autofocus in filter-view ([#1928](https://github.com/onecx/onecx-portal-ui-libs/issues/1928)) ([9c64e0d](https://github.com/onecx/onecx-portal-ui-libs/commit/9c64e0db0f8f57d765c3a6d3f7a9d17628d79b7b)), closes [onecx/internal-tasks#514](https://github.com/onecx/internal-tasks/issues/514)
* v9 column-header getting focused ([#1950](https://github.com/onecx/onecx-portal-ui-libs/issues/1950)) ([abdfd45](https://github.com/onecx/onecx-portal-ui-libs/commit/abdfd45417e3db2254e7db2524e5830e6d07022e))

## [9.1.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0...v9.1.0) (2026-11-03)

### Features

* add tooltips to data table column headers ([#1940](https://github.com/onecx/onecx-portal-ui-libs/issues/1940)) ([5d942c9](https://github.com/onecx/onecx-portal-ui-libs/commit/5d942c9bf32abde07e995232a655035900ede7bf))
* implement issue [#387](https://github.com/onecx/onecx-portal-ui-libs/issues/387) - Render basic row groups in DataTable ([#1815](https://github.com/onecx/onecx-portal-ui-libs/issues/1815)) ([07df0e9](https://github.com/onecx/onecx-portal-ui-libs/commit/07df0e9be820a89c45e72e1402029a5171c310fc))

## [9.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.9999.0...v9.0.0) (2026-10-29)

### ⚠ BREAKING CHANGES

* release v9 major (#1938)

### Features

* add AiCompletionGatherer as transport between consumers and AI provider connector ([#1751](https://github.com/onecx/onecx-portal-ui-libs/issues/1751)) ([0fc949a](https://github.com/onecx/onecx-portal-ui-libs/commit/0fc949a0c136ad23ea038a7437d3cf315ab7a279))
* add fallbackClass to requestIconClassAsync ([#1388](https://github.com/onecx/onecx-portal-ui-libs/issues/1388)) ([e0bf9ea](https://github.com/onecx/onecx-portal-ui-libs/commit/e0bf9eadf6e60ec49e058d095f061ba66e5a73b6))
* add i18n to workspace topic ([#1427](https://github.com/onecx/onecx-portal-ui-libs/issues/1427)) ([61038bd](https://github.com/onecx/onecx-portal-ui-libs/commit/61038bd6b26d4e332506dec211568bfb5b995bfc))
* add OneCXAiCompletionService ([#1789](https://github.com/onecx/onecx-portal-ui-libs/issues/1789)) ([a8de67f](https://github.com/onecx/onecx-portal-ui-libs/commit/a8de67f363b4b502d00418c2b4f61c793f988415))
* add React shared library support with react_XX share scope ([#1607](https://github.com/onecx/onecx-portal-ui-libs/issues/1607)) ([5dd33ea](https://github.com/onecx/onecx-portal-ui-libs/commit/5dd33eacd374169ce9aeb91100a84268080baa7e))
* Added AiContextGatherer ([#1589](https://github.com/onecx/onecx-portal-ui-libs/issues/1589)) ([2d7dd31](https://github.com/onecx/onecx-portal-ui-libs/commit/2d7dd31d8b092b27c9e5696a2faa2c12b93db0f0))
* bump release version ([#1522](https://github.com/onecx/onecx-portal-ui-libs/issues/1522)) ([5493376](https://github.com/onecx/onecx-portal-ui-libs/commit/5493376f8f4db876eb0a01c118af0966f949f546))
* close-dialog-without-secondary-button ([#1514](https://github.com/onecx/onecx-portal-ui-libs/issues/1514)) ([1de3041](https://github.com/onecx/onecx-portal-ui-libs/commit/1de3041307c88fa61e004daffc4306e165d1e981))
* dynamic app container and dynamic document methods improved ([#1497](https://github.com/onecx/onecx-portal-ui-libs/issues/1497)) ([#1575](https://github.com/onecx/onecx-portal-ui-libs/issues/1575)) ([f976474](https://github.com/onecx/onecx-portal-ui-libs/commit/f976474abc954d77780743beb32016a067eade4b))
* enhance state management in InteractiveDataView ([#1353](https://github.com/onecx/onecx-portal-ui-libs/issues/1353)) ([db2e042](https://github.com/onecx/onecx-portal-ui-libs/commit/db2e0424df72a2278d53654605d41110a6b8bd57))
* extend shared config blacklist with React runtime subpaths and onecx subpaths ([#1615](https://github.com/onecx/onecx-portal-ui-libs/issues/1615)) ([90b96c0](https://github.com/onecx/onecx-portal-ui-libs/commit/90b96c02d9813f871bb980cda35512a3ac1c35bd))
* **filter-view:** add Add Filter dialog ([#1808](https://github.com/onecx/onecx-portal-ui-libs/issues/1808)) ([7d65daf](https://github.com/onecx/onecx-portal-ui-libs/commit/7d65dafa556c74a0c545210cbc240c78ddfb1434))
* implement issue - Pin [@onecx](https://github.com/onecx) peer dependency versions exactly instead of caret ranges ([#1690](https://github.com/onecx/onecx-portal-ui-libs/issues/1690)) ([a900061](https://github.com/onecx/onecx-portal-ui-libs/commit/a900061d6c756e0c779b21747ac6b7e37ad814f5)), closes [#673](https://github.com/onecx/onecx-portal-ui-libs/issues/673) [onecx/internal-tasks#673](https://github.com/onecx/internal-tasks/issues/673)
* implement issue [#1047](https://github.com/onecx/onecx-portal-ui-libs/issues/1047) - feat: migrate v9 UI libraries from PrimeFlex to Tailwind CSS ([#1836](https://github.com/onecx/onecx-portal-ui-libs/issues/1836)) ([192b4db](https://github.com/onecx/onecx-portal-ui-libs/commit/192b4db598daf0b06a586cfe47b16c7a42cd0a58))
* implement issue [#524](https://github.com/onecx/onecx-portal-ui-libs/issues/524) - Add per-button severity support to dialog buttons ([#1665](https://github.com/onecx/onecx-portal-ui-libs/issues/1665)) ([ff4f65d](https://github.com/onecx/onecx-portal-ui-libs/commit/ff4f65def6d437755f6049bafa676cfe3ac112a0))
* implement issue [#640](https://github.com/onecx/onecx-portal-ui-libs/issues/640) - Restore dynamic-translation fallback in missing-translation handler (main) ([#1685](https://github.com/onecx/onecx-portal-ui-libs/issues/1685)) ([dd6297f](https://github.com/onecx/onecx-portal-ui-libs/commit/dd6297f9a11b562c2b2b694df3a38286c7e99f3f))
* implement issue [#707](https://github.com/onecx/onecx-portal-ui-libs/issues/707) - Libs — Angular 21→22 migration ([#1738](https://github.com/onecx/onecx-portal-ui-libs/issues/1738)) ([ff97ccc](https://github.com/onecx/onecx-portal-ui-libs/commit/ff97ccc888c5d6fb1bd829fdd4da8f83baaabf22))
* implement issue [#708](https://github.com/onecx/onecx-portal-ui-libs/issues/708) - Libs - PrimeNG→Optimus UI swap (Phase B) ([#1748](https://github.com/onecx/onecx-portal-ui-libs/issues/1748)) ([1770874](https://github.com/onecx/onecx-portal-ui-libs/commit/17708746ea231a791f3cbcdd1311e41d99ed6d90))
* react integration interface performance improvement  ([#1538](https://github.com/onecx/onecx-portal-ui-libs/issues/1538)) ([a0c13ef](https://github.com/onecx/onecx-portal-ui-libs/commit/a0c13ef95749b50c19ef8c4bf9e1955bcf2f2b33))
* shared shell federation instance util ([#1444](https://github.com/onecx/onecx-portal-ui-libs/issues/1444)) ([dfe1497](https://github.com/onecx/onecx-portal-ui-libs/commit/dfe14974bdbbb4478ddd5e0330f30ba3e1895eb6))
* Sort dropdown loses options when Displayed Columns is empty ([#1668](https://github.com/onecx/onecx-portal-ui-libs/issues/1668)) ([0d62c12](https://github.com/onecx/onecx-portal-ui-libs/commit/0d62c1216bf53730d62696a764e0ba9aa6335ba2))
* trigger release ([#1422](https://github.com/onecx/onecx-portal-ui-libs/issues/1422)) ([75596b3](https://github.com/onecx/onecx-portal-ui-libs/commit/75596b319f6fd321c3917c5fb79d8903bd5c3a63))
* v8 build-utils added ([#1513](https://github.com/onecx/onecx-portal-ui-libs/issues/1513)) ([#1525](https://github.com/onecx/onecx-portal-ui-libs/issues/1525)) ([b8b79d7](https://github.com/onecx/onecx-portal-ui-libs/commit/b8b79d757c4d6a9c568b0065e96e7d8503669499))
* v9 custom column header ([#1506](https://github.com/onecx/onecx-portal-ui-libs/issues/1506)) ([7e80404](https://github.com/onecx/onecx-portal-ui-libs/commit/7e8040406bc4df8fe068310217221af04be37e3a)), closes [#1491](https://github.com/onecx/onecx-portal-ui-libs/issues/1491) [#1516](https://github.com/onecx/onecx-portal-ui-libs/issues/1516)

### Bug Fixes

* a11y - chart legends in high contrast mode ([#1511](https://github.com/onecx/onecx-portal-ui-libs/issues/1511)) ([9d8cce4](https://github.com/onecx/onecx-portal-ui-libs/commit/9d8cce4393ce79fcf5918c6045d82c5eddd3f0aa))
* a11y - filter count ([#1480](https://github.com/onecx/onecx-portal-ui-libs/issues/1480)) ([7280ffb](https://github.com/onecx/onecx-portal-ui-libs/commit/7280ffb11e5607b3de270ce669cab372d31a96b3))
* a11y portal dialog enhancement ([#1517](https://github.com/onecx/onecx-portal-ui-libs/issues/1517)) ([5f42e03](https://github.com/onecx/onecx-portal-ui-libs/commit/5f42e03b4097ef403a27bd0f3374aee17003f91e))
* add router link fields in 3 components, fix tests ([#1527](https://github.com/onecx/onecx-portal-ui-libs/issues/1527)) ([cccce10](https://github.com/onecx/onecx-portal-ui-libs/commit/cccce1049e7c62d2cda174d9f7ffe479e904677f))
* added new scss to package and project ([#1468](https://github.com/onecx/onecx-portal-ui-libs/issues/1468)) ([#1471](https://github.com/onecx/onecx-portal-ui-libs/issues/1471)) ([12be533](https://github.com/onecx/onecx-portal-ui-libs/commit/12be533aa62198418ed874649db378ccf1fae58b))
* added onCloseFocus ([#1561](https://github.com/onecx/onecx-portal-ui-libs/issues/1561)) ([dbb1167](https://github.com/onecx/onecx-portal-ui-libs/commit/dbb1167f68b03254acd6a9bb15a23819ab10326b))
* axe issue ([#1515](https://github.com/onecx/onecx-portal-ui-libs/issues/1515)) ([87225c3](https://github.com/onecx/onecx-portal-ui-libs/commit/87225c3ade625e781d8b0d1c8b6a3087fa6dfb52))
* data pipe error ([#1459](https://github.com/onecx/onecx-portal-ui-libs/issues/1459)) ([#1464](https://github.com/onecx/onecx-portal-ui-libs/issues/1464)) ([d1b5b27](https://github.com/onecx/onecx-portal-ui-libs/commit/d1b5b2701a781322caa3d73f24bd3775ec0f2f79))
* data-table stories ([#1432](https://github.com/onecx/onecx-portal-ui-libs/issues/1432)) ([#1434](https://github.com/onecx/onecx-portal-ui-libs/issues/1434)) ([f6ef12e](https://github.com/onecx/onecx-portal-ui-libs/commit/f6ef12e82ea1667cc7eef67db9b03c9634c6931f))
* dynamic scoping adjustments ([#1500](https://github.com/onecx/onecx-portal-ui-libs/issues/1500)) ([08bd4f0](https://github.com/onecx/onecx-portal-ui-libs/commit/08bd4f0fa2ae1654de431720033ab2a039eafb70))
* enable Sonar SCM detection and checkout v7 ([#1769](https://github.com/onecx/onecx-portal-ui-libs/issues/1769)) ([6ca2af2](https://github.com/onecx/onecx-portal-ui-libs/commit/6ca2af2e9c36c9bfe54c4eed8f4d572f18cc8e1b))
* filter view custom no selection template story ([#1433](https://github.com/onecx/onecx-portal-ui-libs/issues/1433)) ([#1435](https://github.com/onecx/onecx-portal-ui-libs/issues/1435)) ([8e218e3](https://github.com/onecx/onecx-portal-ui-libs/commit/8e218e37420a0700760fdc98df5b52c38b4c2c7e))
* generator related conversions ([#1378](https://github.com/onecx/onecx-portal-ui-libs/issues/1378)) ([a2cbe83](https://github.com/onecx/onecx-portal-ui-libs/commit/a2cbe83f338710f46d561e043c32c0dda6b1d2a4))
* implement issue [#1011](https://github.com/onecx/onecx-portal-ui-libs/issues/1011) - InteractiveDataView Storybook grid cards render a broken image and a blank title ([#1824](https://github.com/onecx/onecx-portal-ui-libs/issues/1824)) ([a15470f](https://github.com/onecx/onecx-portal-ui-libs/commit/a15470fee1b1e232bbe6d6e152bdf760dc86e3e1))
* implement issue [#706](https://github.com/onecx/onecx-portal-ui-libs/issues/706) - Libs — Standardize CI on Node 24 ([#1737](https://github.com/onecx/onecx-portal-ui-libs/issues/1737)) ([1b745da](https://github.com/onecx/onecx-portal-ui-libs/commit/1b745da221222d24cb2c41056b37e31b98f0b82a))
* improve shell instance fallback logic ([#1518](https://github.com/onecx/onecx-portal-ui-libs/issues/1518)) ([4a4c949](https://github.com/onecx/onecx-portal-ui-libs/commit/4a4c94963f35fcb052df32eb98adaf04655ae826))
* inject in factory for theme overrides fixed ([#1454](https://github.com/onecx/onecx-portal-ui-libs/issues/1454)) ([3fad66a](https://github.com/onecx/onecx-portal-ui-libs/commit/3fad66a37c1a6cee4513f3f7ce9cf71bd4499ff0))
* issues observed after adapting to state service ([#1573](https://github.com/onecx/onecx-portal-ui-libs/issues/1573)) ([18b9ed4](https://github.com/onecx/onecx-portal-ui-libs/commit/18b9ed41bd417c68106d4912eb0b553f56b37324))
* make imagePath optional ([4cd5059](https://github.com/onecx/onecx-portal-ui-libs/commit/4cd505909e9ed8609abd3e7d4e1f8ceb60facd1f))
* missing translation flickering issue ([#1496](https://github.com/onecx/onecx-portal-ui-libs/issues/1496)) ([863f903](https://github.com/onecx/onecx-portal-ui-libs/commit/863f903fdb3fdd9fe7014e8cff8962632f332fe2))
* React libs typescript ([#1425](https://github.com/onecx/onecx-portal-ui-libs/issues/1425)) ([80ed8b4](https://github.com/onecx/onecx-portal-ui-libs/commit/80ed8b43eeb0ec04b132d169cfb2fcdf9799c2d5))
* **react:** improve permission provider performance and i18n initiali… ([#1587](https://github.com/onecx/onecx-portal-ui-libs/issues/1587)) ([784b1b8](https://github.com/onecx/onecx-portal-ui-libs/commit/784b1b8ea9706303c3196e3c019b761eb9548ce6))
* remove ng-reflect and update harnesses ([#1403](https://github.com/onecx/onecx-portal-ui-libs/issues/1403)) ([ca79e9d](https://github.com/onecx/onecx-portal-ui-libs/commit/ca79e9dd955df29809e3a804f49da6c88384f00e))
* resolve gatherer id issues when using multiple gatherers ([#1812](https://github.com/onecx/onecx-portal-ui-libs/issues/1812)) ([e21d5a7](https://github.com/onecx/onecx-portal-ui-libs/commit/e21d5a777b8627136ebadd8d429d13e13feb0341))
* restore execute bit on scripts ([#1800](https://github.com/onecx/onecx-portal-ui-libs/issues/1800)) ([477ff88](https://github.com/onecx/onecx-portal-ui-libs/commit/477ff88083c01269376f6a17c412cdfdeb8c9b7e))
* router link in additional actions ([#1431](https://github.com/onecx/onecx-portal-ui-libs/issues/1431)) ([c828823](https://github.com/onecx/onecx-portal-ui-libs/commit/c828823bffd90dc7deb79a901ad6ce45205738e2))
* router link in page header ([#1405](https://github.com/onecx/onecx-portal-ui-libs/issues/1405)) ([b5cd64a](https://github.com/onecx/onecx-portal-ui-libs/commit/b5cd64a75a11fa0b29d862899e164953a34057c8))
* search header viewMode efffect and storybook ([#1453](https://github.com/onecx/onecx-portal-ui-libs/issues/1453)) ([#1479](https://github.com/onecx/onecx-portal-ui-libs/issues/1479)) ([04cb74b](https://github.com/onecx/onecx-portal-ui-libs/commit/04cb74be2a21260d2a26792e242fe0afa2ee5659))
* Sonarqube difference error [#774](https://github.com/onecx/onecx-portal-ui-libs/issues/774) ([#1724](https://github.com/onecx/onecx-portal-ui-libs/issues/1724)) ([6c3bd63](https://github.com/onecx/onecx-portal-ui-libs/commit/6c3bd637e0ee44bacfc5bf92529c32b295ebc24d))
* tooltip for disabled menu items ([#1733](https://github.com/onecx/onecx-portal-ui-libs/issues/1733)) ([01e04e6](https://github.com/onecx/onecx-portal-ui-libs/commit/01e04e65cab66af3783e57160db30917c166b787))
* update build configuration and module exports for react libraries ([#1443](https://github.com/onecx/onecx-portal-ui-libs/issues/1443)) ([2fae388](https://github.com/onecx/onecx-portal-ui-libs/commit/2fae38881aca0ec137d2aea359edaf81a429e24e))
* update empty message template in data list grid component ([#1705](https://github.com/onecx/onecx-portal-ui-libs/issues/1705)) ([ee04f8a](https://github.com/onecx/onecx-portal-ui-libs/commit/ee04f8a02c8baecaea0985cdb73c865cc6f7f0d8))
* update js-yaml versions to 4.3.1 or 3.15.1 ([#1650](https://github.com/onecx/onecx-portal-ui-libs/issues/1650)) ([75ed5bd](https://github.com/onecx/onecx-portal-ui-libs/commit/75ed5bd7a5ece8bcf05dfefd326c4255dd967173))
* v9 draggable dialog in ocx-column-group-selector ([#1700](https://github.com/onecx/onecx-portal-ui-libs/issues/1700)) ([f9432bf](https://github.com/onecx/onecx-portal-ui-libs/commit/f9432bfcb28afb9c81c7b4920af2deeb371a3777))
* v9 filter column translation issues ([#1633](https://github.com/onecx/onecx-portal-ui-libs/issues/1633)) ([a1f10b4](https://github.com/onecx/onecx-portal-ui-libs/commit/a1f10b410e55851741842fa4f25b9af693290949))
* v9 filter duplicates ([#1577](https://github.com/onecx/onecx-portal-ui-libs/issues/1577)) ([93bdb04](https://github.com/onecx/onecx-portal-ui-libs/commit/93bdb040df82eb879b6c3694329c1b40ea276c2c))
* v9 implement issue [#970](https://github.com/onecx/onecx-portal-ui-libs/issues/970) - Column Group Selector Issues ([#1816](https://github.com/onecx/onecx-portal-ui-libs/issues/1816)) ([9165309](https://github.com/onecx/onecx-portal-ui-libs/commit/91653091d3cda6bf3e614da95fada27b6369f889))
* v9 primeng autofocus issue ([#1708](https://github.com/onecx/onecx-portal-ui-libs/issues/1708)) ([13e3132](https://github.com/onecx/onecx-portal-ui-libs/commit/13e31329a5a758c1b21c50773e87a900f54e7776))
* v9 resizableColumnGroupSelectorDialog default value ([#1917](https://github.com/onecx/onecx-portal-ui-libs/issues/1917)) ([3c02e1f](https://github.com/onecx/onecx-portal-ui-libs/commit/3c02e1f639bb9a5d8fcdd66fbedcb81ed6ce53af))
* v9-portal-message-service change to warn ([#1644](https://github.com/onecx/onecx-portal-ui-libs/issues/1644)) ([25e3ce6](https://github.com/onecx/onecx-portal-ui-libs/commit/25e3ce6b60cd6ce58f03b8af4d2ae029f5a3cc9f))

### Chores

* **ci:** add feat/theme-v2 to pull request trigger branches ([#1717](https://github.com/onecx/onecx-portal-ui-libs/issues/1717)) ([645776b](https://github.com/onecx/onecx-portal-ui-libs/commit/645776bbed2fdad16b6370e7ed0c9c542ebb6314))
* release v9 major ([#1938](https://github.com/onecx/onecx-portal-ui-libs/issues/1938)) ([d7b7583](https://github.com/onecx/onecx-portal-ui-libs/commit/d7b7583ad29b1ab7bc0c6130102a1b4756289288))
* **release:** -v9.0.0-rc.1 [skip ci] ([d9fe47e](https://github.com/onecx/onecx-portal-ui-libs/commit/d9fe47e82ae1561605e036aefe5c73bc97836b6c)), closes [#1418](https://github.com/onecx/onecx-portal-ui-libs/issues/1418)
* **release:** -v9.0.0-rc.10 [skip ci] ([064ed86](https://github.com/onecx/onecx-portal-ui-libs/commit/064ed86abd1b7570d08d9c1449df28df4c3d23e7))
* **release:** -v9.0.0-rc.11 [skip ci] ([dab6cdc](https://github.com/onecx/onecx-portal-ui-libs/commit/dab6cdcbb980066c273007b0eb3dd4edff09a823))
* **release:** -v9.0.0-rc.12 [skip ci] ([8d22336](https://github.com/onecx/onecx-portal-ui-libs/commit/8d223368ad9136754ccc322af4328788b45950a6))
* **release:** -v9.0.0-rc.13 [skip ci] ([4525b51](https://github.com/onecx/onecx-portal-ui-libs/commit/4525b51f18ea62b9b11a3a9eda27972d96325b7e))
* **release:** -v9.0.0-rc.14 [skip ci] ([3e0ed1b](https://github.com/onecx/onecx-portal-ui-libs/commit/3e0ed1bcbfe0fe9c7e47a9bb18c94cbf7d1da0b7))
* **release:** -v9.0.0-rc.15 [skip ci] ([3580eb5](https://github.com/onecx/onecx-portal-ui-libs/commit/3580eb53a96ead2f0b0a399e7f865654cf5dbf51))
* **release:** -v9.0.0-rc.16 [skip ci] ([7bd9ce4](https://github.com/onecx/onecx-portal-ui-libs/commit/7bd9ce4397d730f25fe6c8a9c2120be3e3524b1b))
* **release:** -v9.0.0-rc.2 [skip ci] ([eedac06](https://github.com/onecx/onecx-portal-ui-libs/commit/eedac06ab12dd5d4ed77e024ae9d0e34b3c56d0b))
* **release:** -v9.0.0-rc.3 [skip ci] ([af3b8c8](https://github.com/onecx/onecx-portal-ui-libs/commit/af3b8c859d640e911ae0fe2ba886cdd6a82fc0c8))
* **release:** -v9.0.0-rc.4 [skip ci] ([5e27488](https://github.com/onecx/onecx-portal-ui-libs/commit/5e2748865c6e959d75dd7b6e75c48a08118b6453))
* **release:** -v9.0.0-rc.5 [skip ci] ([a5a8a25](https://github.com/onecx/onecx-portal-ui-libs/commit/a5a8a258cbbf4056e74ec2eb7ffd331ffb94abd9))
* **release:** -v9.0.0-rc.6 [skip ci] ([68e7882](https://github.com/onecx/onecx-portal-ui-libs/commit/68e7882d96236a7eca63da037f0eea121154fdbb))
* **release:** -v9.0.0-rc.7 [skip ci] ([0ed4c4e](https://github.com/onecx/onecx-portal-ui-libs/commit/0ed4c4ee8cf7e55db09b1b115dbc2f939b43f6a8))
* **release:** -v9.0.0-rc.8 [skip ci] ([31afaf2](https://github.com/onecx/onecx-portal-ui-libs/commit/31afaf2fb3cd1ed5599547096f8a0eb2c06cbd9c))
* **release:** -v9.0.0-rc.9 [skip ci] ([be9adbc](https://github.com/onecx/onecx-portal-ui-libs/commit/be9adbc8285a99c9cc684f69a49b3f3a47ee4215))

### Refactoring

* improve tooltip and aria-label for reset button in ocx-search-header ([#1754](https://github.com/onecx/onecx-portal-ui-libs/issues/1754)) ([2f617e0](https://github.com/onecx/onecx-portal-ui-libs/commit/2f617e05ea4ac7ec5a49b257af6d2ed0300b7d9c))

## [9.0.0-rc.16](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.15...v9.0.0-rc.16) (2026-10-28)

### Bug Fixes

* v9 implement issue [#970](https://github.com/onecx/onecx-portal-ui-libs/issues/970) - Column Group Selector Issues ([#1816](https://github.com/onecx/onecx-portal-ui-libs/issues/1816)) ([9165309](https://github.com/onecx/onecx-portal-ui-libs/commit/91653091d3cda6bf3e614da95fada27b6369f889))
* v9 resizableColumnGroupSelectorDialog default value ([#1917](https://github.com/onecx/onecx-portal-ui-libs/issues/1917)) ([3c02e1f](https://github.com/onecx/onecx-portal-ui-libs/commit/3c02e1f639bb9a5d8fcdd66fbedcb81ed6ce53af))

## [9.0.0-rc.15](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.14...v9.0.0-rc.15) (2026-10-21)

### Features

* **filter-view:** add Add Filter dialog ([#1808](https://github.com/onecx/onecx-portal-ui-libs/issues/1808)) ([7d65daf](https://github.com/onecx/onecx-portal-ui-libs/commit/7d65dafa556c74a0c545210cbc240c78ddfb1434))
* implement issue [#1047](https://github.com/onecx/onecx-portal-ui-libs/issues/1047) - feat: migrate v9 UI libraries from PrimeFlex to Tailwind CSS ([#1836](https://github.com/onecx/onecx-portal-ui-libs/issues/1836)) ([192b4db](https://github.com/onecx/onecx-portal-ui-libs/commit/192b4db598daf0b06a586cfe47b16c7a42cd0a58))

### Bug Fixes

* enable Sonar SCM detection and checkout v7 ([#1769](https://github.com/onecx/onecx-portal-ui-libs/issues/1769)) ([6ca2af2](https://github.com/onecx/onecx-portal-ui-libs/commit/6ca2af2e9c36c9bfe54c4eed8f4d572f18cc8e1b))
* implement issue [#1011](https://github.com/onecx/onecx-portal-ui-libs/issues/1011) - InteractiveDataView Storybook grid cards render a broken image and a blank title ([#1824](https://github.com/onecx/onecx-portal-ui-libs/issues/1824)) ([a15470f](https://github.com/onecx/onecx-portal-ui-libs/commit/a15470fee1b1e232bbe6d6e152bdf760dc86e3e1))
* resolve gatherer id issues when using multiple gatherers ([#1812](https://github.com/onecx/onecx-portal-ui-libs/issues/1812)) ([e21d5a7](https://github.com/onecx/onecx-portal-ui-libs/commit/e21d5a777b8627136ebadd8d429d13e13feb0341))

## [9.0.0-rc.14](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.13...v9.0.0-rc.14) (2026-10-07)

### Features

* add AiCompletionGatherer as transport between consumers and AI provider connector ([#1751](https://github.com/onecx/onecx-portal-ui-libs/issues/1751)) ([0fc949a](https://github.com/onecx/onecx-portal-ui-libs/commit/0fc949a0c136ad23ea038a7437d3cf315ab7a279))
* add OneCXAiCompletionService ([#1789](https://github.com/onecx/onecx-portal-ui-libs/issues/1789)) ([a8de67f](https://github.com/onecx/onecx-portal-ui-libs/commit/a8de67f363b4b502d00418c2b4f61c793f988415))
* extend shared config blacklist with React runtime subpaths and onecx subpaths ([#1615](https://github.com/onecx/onecx-portal-ui-libs/issues/1615)) ([90b96c0](https://github.com/onecx/onecx-portal-ui-libs/commit/90b96c02d9813f871bb980cda35512a3ac1c35bd))
* implement issue - Pin [@onecx](https://github.com/onecx) peer dependency versions exactly instead of caret ranges ([#1690](https://github.com/onecx/onecx-portal-ui-libs/issues/1690)) ([a900061](https://github.com/onecx/onecx-portal-ui-libs/commit/a900061d6c756e0c779b21747ac6b7e37ad814f5)), closes [#673](https://github.com/onecx/onecx-portal-ui-libs/issues/673) [onecx/internal-tasks#673](https://github.com/onecx/internal-tasks/issues/673)
* implement issue [#524](https://github.com/onecx/onecx-portal-ui-libs/issues/524) - Add per-button severity support to dialog buttons ([#1665](https://github.com/onecx/onecx-portal-ui-libs/issues/1665)) ([ff4f65d](https://github.com/onecx/onecx-portal-ui-libs/commit/ff4f65def6d437755f6049bafa676cfe3ac112a0))
* implement issue [#640](https://github.com/onecx/onecx-portal-ui-libs/issues/640) - Restore dynamic-translation fallback in missing-translation handler (main) ([#1685](https://github.com/onecx/onecx-portal-ui-libs/issues/1685)) ([dd6297f](https://github.com/onecx/onecx-portal-ui-libs/commit/dd6297f9a11b562c2b2b694df3a38286c7e99f3f))
* implement issue [#707](https://github.com/onecx/onecx-portal-ui-libs/issues/707) - Libs — Angular 21→22 migration ([#1738](https://github.com/onecx/onecx-portal-ui-libs/issues/1738)) ([ff97ccc](https://github.com/onecx/onecx-portal-ui-libs/commit/ff97ccc888c5d6fb1bd829fdd4da8f83baaabf22))
* implement issue [#708](https://github.com/onecx/onecx-portal-ui-libs/issues/708) - Libs - PrimeNG→Optimus UI swap (Phase B) ([#1748](https://github.com/onecx/onecx-portal-ui-libs/issues/1748)) ([1770874](https://github.com/onecx/onecx-portal-ui-libs/commit/17708746ea231a791f3cbcdd1311e41d99ed6d90))
* Sort dropdown loses options when Displayed Columns is empty ([#1668](https://github.com/onecx/onecx-portal-ui-libs/issues/1668)) ([0d62c12](https://github.com/onecx/onecx-portal-ui-libs/commit/0d62c1216bf53730d62696a764e0ba9aa6335ba2))

### Bug Fixes

* implement issue [#706](https://github.com/onecx/onecx-portal-ui-libs/issues/706) - Libs — Standardize CI on Node 24 ([#1737](https://github.com/onecx/onecx-portal-ui-libs/issues/1737)) ([1b745da](https://github.com/onecx/onecx-portal-ui-libs/commit/1b745da221222d24cb2c41056b37e31b98f0b82a))
* restore execute bit on scripts ([#1800](https://github.com/onecx/onecx-portal-ui-libs/issues/1800)) ([477ff88](https://github.com/onecx/onecx-portal-ui-libs/commit/477ff88083c01269376f6a17c412cdfdeb8c9b7e))
* Sonarqube difference error [#774](https://github.com/onecx/onecx-portal-ui-libs/issues/774) ([#1724](https://github.com/onecx/onecx-portal-ui-libs/issues/1724)) ([6c3bd63](https://github.com/onecx/onecx-portal-ui-libs/commit/6c3bd637e0ee44bacfc5bf92529c32b295ebc24d))
* tooltip for disabled menu items ([#1733](https://github.com/onecx/onecx-portal-ui-libs/issues/1733)) ([01e04e6](https://github.com/onecx/onecx-portal-ui-libs/commit/01e04e65cab66af3783e57160db30917c166b787))
* update empty message template in data list grid component ([#1705](https://github.com/onecx/onecx-portal-ui-libs/issues/1705)) ([ee04f8a](https://github.com/onecx/onecx-portal-ui-libs/commit/ee04f8a02c8baecaea0985cdb73c865cc6f7f0d8))
* update js-yaml versions to 4.3.1 or 3.15.1 ([#1650](https://github.com/onecx/onecx-portal-ui-libs/issues/1650)) ([75ed5bd](https://github.com/onecx/onecx-portal-ui-libs/commit/75ed5bd7a5ece8bcf05dfefd326c4255dd967173))
* v9 draggable dialog in ocx-column-group-selector ([#1700](https://github.com/onecx/onecx-portal-ui-libs/issues/1700)) ([f9432bf](https://github.com/onecx/onecx-portal-ui-libs/commit/f9432bfcb28afb9c81c7b4920af2deeb371a3777))
* v9 filter column translation issues ([#1633](https://github.com/onecx/onecx-portal-ui-libs/issues/1633)) ([a1f10b4](https://github.com/onecx/onecx-portal-ui-libs/commit/a1f10b410e55851741842fa4f25b9af693290949))
* v9 primeng autofocus issue ([#1708](https://github.com/onecx/onecx-portal-ui-libs/issues/1708)) ([13e3132](https://github.com/onecx/onecx-portal-ui-libs/commit/13e31329a5a758c1b21c50773e87a900f54e7776))
* v9-portal-message-service change to warn ([#1644](https://github.com/onecx/onecx-portal-ui-libs/issues/1644)) ([25e3ce6](https://github.com/onecx/onecx-portal-ui-libs/commit/25e3ce6b60cd6ce58f03b8af4d2ae029f5a3cc9f))

### Chores

* **ci:** add feat/theme-v2 to pull request trigger branches ([#1717](https://github.com/onecx/onecx-portal-ui-libs/issues/1717)) ([645776b](https://github.com/onecx/onecx-portal-ui-libs/commit/645776bbed2fdad16b6370e7ed0c9c542ebb6314))

### Refactoring

* improve tooltip and aria-label for reset button in ocx-search-header ([#1754](https://github.com/onecx/onecx-portal-ui-libs/issues/1754)) ([2f617e0](https://github.com/onecx/onecx-portal-ui-libs/commit/2f617e05ea4ac7ec5a49b257af6d2ed0300b7d9c))

## [9.0.0-rc.13](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.12...v9.0.0-rc.13) (2026-07-20)

### Features

* add React shared library support with react_XX share scope ([#1607](https://github.com/onecx/onecx-portal-ui-libs/issues/1607)) ([5dd33ea](https://github.com/onecx/onecx-portal-ui-libs/commit/5dd33eacd374169ce9aeb91100a84268080baa7e))

## [9.0.0-rc.12](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.11...v9.0.0-rc.12) (2026-07-14)

### Features

* Added AiContextGatherer ([#1589](https://github.com/onecx/onecx-portal-ui-libs/issues/1589)) ([2d7dd31](https://github.com/onecx/onecx-portal-ui-libs/commit/2d7dd31d8b092b27c9e5696a2faa2c12b93db0f0))

## [9.0.0-rc.11](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.10...v9.0.0-rc.11) (2026-07-06)

### Features

* dynamic app container and dynamic document methods improved ([#1497](https://github.com/onecx/onecx-portal-ui-libs/issues/1497)) ([#1575](https://github.com/onecx/onecx-portal-ui-libs/issues/1575)) ([f976474](https://github.com/onecx/onecx-portal-ui-libs/commit/f976474abc954d77780743beb32016a067eade4b))

### Bug Fixes

* issues observed after adapting to state service ([#1573](https://github.com/onecx/onecx-portal-ui-libs/issues/1573)) ([18b9ed4](https://github.com/onecx/onecx-portal-ui-libs/commit/18b9ed41bd417c68106d4912eb0b553f56b37324))
* **react:** improve permission provider performance and i18n initiali… ([#1587](https://github.com/onecx/onecx-portal-ui-libs/issues/1587)) ([784b1b8](https://github.com/onecx/onecx-portal-ui-libs/commit/784b1b8ea9706303c3196e3c019b761eb9548ce6))
* v9 filter duplicates ([#1577](https://github.com/onecx/onecx-portal-ui-libs/issues/1577)) ([93bdb04](https://github.com/onecx/onecx-portal-ui-libs/commit/93bdb040df82eb879b6c3694329c1b40ea276c2c))

## [9.0.0-rc.10](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.9...v9.0.0-rc.10) (2026-06-25)

### Bug Fixes

* make imagePath optional ([4cd5059](https://github.com/onecx/onecx-portal-ui-libs/commit/4cd505909e9ed8609abd3e7d4e1f8ceb60facd1f))

## [9.0.0-rc.9](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.8...v9.0.0-rc.9) (2026-06-23)

### Bug Fixes

* added onCloseFocus ([#1561](https://github.com/onecx/onecx-portal-ui-libs/issues/1561)) ([dbb1167](https://github.com/onecx/onecx-portal-ui-libs/commit/dbb1167f68b03254acd6a9bb15a23819ab10326b))

## [9.0.0-rc.8](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.7...v9.0.0-rc.8) (2026-06-17)

### Features

* react integration interface performance improvement  ([#1538](https://github.com/onecx/onecx-portal-ui-libs/issues/1538)) ([a0c13ef](https://github.com/onecx/onecx-portal-ui-libs/commit/a0c13ef95749b50c19ef8c4bf9e1955bcf2f2b33))
* v9 custom column header ([#1506](https://github.com/onecx/onecx-portal-ui-libs/issues/1506)) ([7e80404](https://github.com/onecx/onecx-portal-ui-libs/commit/7e8040406bc4df8fe068310217221af04be37e3a)), closes [#1491](https://github.com/onecx/onecx-portal-ui-libs/issues/1491) [#1516](https://github.com/onecx/onecx-portal-ui-libs/issues/1516)

### Bug Fixes

* a11y - chart legends in high contrast mode ([#1511](https://github.com/onecx/onecx-portal-ui-libs/issues/1511)) ([9d8cce4](https://github.com/onecx/onecx-portal-ui-libs/commit/9d8cce4393ce79fcf5918c6045d82c5eddd3f0aa))
* add router link fields in 3 components, fix tests ([#1527](https://github.com/onecx/onecx-portal-ui-libs/issues/1527)) ([cccce10](https://github.com/onecx/onecx-portal-ui-libs/commit/cccce1049e7c62d2cda174d9f7ffe479e904677f))

## [9.0.0-rc.7](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.6...v9.0.0-rc.7) (2026-06-15)

### Features

* close-dialog-without-secondary-button ([#1514](https://github.com/onecx/onecx-portal-ui-libs/issues/1514)) ([1de3041](https://github.com/onecx/onecx-portal-ui-libs/commit/1de3041307c88fa61e004daffc4306e165d1e981))
* v8 build-utils added ([#1513](https://github.com/onecx/onecx-portal-ui-libs/issues/1513)) ([#1525](https://github.com/onecx/onecx-portal-ui-libs/issues/1525)) ([b8b79d7](https://github.com/onecx/onecx-portal-ui-libs/commit/b8b79d757c4d6a9c568b0065e96e7d8503669499))

### Bug Fixes

* a11y - filter count ([#1480](https://github.com/onecx/onecx-portal-ui-libs/issues/1480)) ([7280ffb](https://github.com/onecx/onecx-portal-ui-libs/commit/7280ffb11e5607b3de270ce669cab372d31a96b3))
* a11y portal dialog enhancement ([#1517](https://github.com/onecx/onecx-portal-ui-libs/issues/1517)) ([5f42e03](https://github.com/onecx/onecx-portal-ui-libs/commit/5f42e03b4097ef403a27bd0f3374aee17003f91e))
* axe issue ([#1515](https://github.com/onecx/onecx-portal-ui-libs/issues/1515)) ([87225c3](https://github.com/onecx/onecx-portal-ui-libs/commit/87225c3ade625e781d8b0d1c8b6a3087fa6dfb52))

## [9.0.0-rc.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.5...v9.0.0-rc.6) (2026-06-09)

### Features

* bump release version ([#1522](https://github.com/onecx/onecx-portal-ui-libs/issues/1522)) ([5493376](https://github.com/onecx/onecx-portal-ui-libs/commit/5493376f8f4db876eb0a01c118af0966f949f546))

## [9.0.0-rc.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.4...v9.0.0-rc.5) (2026-06-09)

### Features

* add fallbackClass to requestIconClassAsync ([#1388](https://github.com/onecx/onecx-portal-ui-libs/issues/1388)) ([e0bf9ea](https://github.com/onecx/onecx-portal-ui-libs/commit/e0bf9eadf6e60ec49e058d095f061ba66e5a73b6))
* enhance state management in InteractiveDataView ([#1353](https://github.com/onecx/onecx-portal-ui-libs/issues/1353)) ([db2e042](https://github.com/onecx/onecx-portal-ui-libs/commit/db2e0424df72a2278d53654605d41110a6b8bd57))
* shared shell federation instance util ([#1444](https://github.com/onecx/onecx-portal-ui-libs/issues/1444)) ([dfe1497](https://github.com/onecx/onecx-portal-ui-libs/commit/dfe14974bdbbb4478ddd5e0330f30ba3e1895eb6))

### Bug Fixes

* added new scss to package and project ([#1468](https://github.com/onecx/onecx-portal-ui-libs/issues/1468)) ([#1471](https://github.com/onecx/onecx-portal-ui-libs/issues/1471)) ([12be533](https://github.com/onecx/onecx-portal-ui-libs/commit/12be533aa62198418ed874649db378ccf1fae58b))
* data pipe error ([#1459](https://github.com/onecx/onecx-portal-ui-libs/issues/1459)) ([#1464](https://github.com/onecx/onecx-portal-ui-libs/issues/1464)) ([d1b5b27](https://github.com/onecx/onecx-portal-ui-libs/commit/d1b5b2701a781322caa3d73f24bd3775ec0f2f79))
* dynamic scoping adjustments ([#1500](https://github.com/onecx/onecx-portal-ui-libs/issues/1500)) ([08bd4f0](https://github.com/onecx/onecx-portal-ui-libs/commit/08bd4f0fa2ae1654de431720033ab2a039eafb70))
* improve shell instance fallback logic ([#1518](https://github.com/onecx/onecx-portal-ui-libs/issues/1518)) ([4a4c949](https://github.com/onecx/onecx-portal-ui-libs/commit/4a4c94963f35fcb052df32eb98adaf04655ae826))
* missing translation flickering issue ([#1496](https://github.com/onecx/onecx-portal-ui-libs/issues/1496)) ([863f903](https://github.com/onecx/onecx-portal-ui-libs/commit/863f903fdb3fdd9fe7014e8cff8962632f332fe2))
* remove ng-reflect and update harnesses ([#1403](https://github.com/onecx/onecx-portal-ui-libs/issues/1403)) ([ca79e9d](https://github.com/onecx/onecx-portal-ui-libs/commit/ca79e9dd955df29809e3a804f49da6c88384f00e))
* search header viewMode efffect and storybook ([#1453](https://github.com/onecx/onecx-portal-ui-libs/issues/1453)) ([#1479](https://github.com/onecx/onecx-portal-ui-libs/issues/1479)) ([04cb74b](https://github.com/onecx/onecx-portal-ui-libs/commit/04cb74be2a21260d2a26792e242fe0afa2ee5659))

## [9.0.0-rc.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.3...v9.0.0-rc.4) (2026-05-21)

### Bug Fixes

* data-table stories ([#1432](https://github.com/onecx/onecx-portal-ui-libs/issues/1432)) ([#1434](https://github.com/onecx/onecx-portal-ui-libs/issues/1434)) ([f6ef12e](https://github.com/onecx/onecx-portal-ui-libs/commit/f6ef12e82ea1667cc7eef67db9b03c9634c6931f))
* filter view custom no selection template story ([#1433](https://github.com/onecx/onecx-portal-ui-libs/issues/1433)) ([#1435](https://github.com/onecx/onecx-portal-ui-libs/issues/1435)) ([8e218e3](https://github.com/onecx/onecx-portal-ui-libs/commit/8e218e37420a0700760fdc98df5b52c38b4c2c7e))
* generator related conversions ([#1378](https://github.com/onecx/onecx-portal-ui-libs/issues/1378)) ([a2cbe83](https://github.com/onecx/onecx-portal-ui-libs/commit/a2cbe83f338710f46d561e043c32c0dda6b1d2a4))
* inject in factory for theme overrides fixed ([#1454](https://github.com/onecx/onecx-portal-ui-libs/issues/1454)) ([3fad66a](https://github.com/onecx/onecx-portal-ui-libs/commit/3fad66a37c1a6cee4513f3f7ce9cf71bd4499ff0))
* React libs typescript ([#1425](https://github.com/onecx/onecx-portal-ui-libs/issues/1425)) ([80ed8b4](https://github.com/onecx/onecx-portal-ui-libs/commit/80ed8b43eeb0ec04b132d169cfb2fcdf9799c2d5))
* router link in additional actions ([#1431](https://github.com/onecx/onecx-portal-ui-libs/issues/1431)) ([c828823](https://github.com/onecx/onecx-portal-ui-libs/commit/c828823bffd90dc7deb79a901ad6ce45205738e2))
* update build configuration and module exports for react libraries ([#1443](https://github.com/onecx/onecx-portal-ui-libs/issues/1443)) ([2fae388](https://github.com/onecx/onecx-portal-ui-libs/commit/2fae38881aca0ec137d2aea359edaf81a429e24e))

## [9.0.0-rc.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.2...v9.0.0-rc.3) (2026-05-12)

### Features

* add i18n to workspace topic ([#1427](https://github.com/onecx/onecx-portal-ui-libs/issues/1427)) ([61038bd](https://github.com/onecx/onecx-portal-ui-libs/commit/61038bd6b26d4e332506dec211568bfb5b995bfc))

### Bug Fixes

* router link in page header ([#1405](https://github.com/onecx/onecx-portal-ui-libs/issues/1405)) ([b5cd64a](https://github.com/onecx/onecx-portal-ui-libs/commit/b5cd64a75a11fa0b29d862899e164953a34057c8))

## [9.0.0-rc.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v9.0.0-rc.1...v9.0.0-rc.2) (2026-05-11)

### Features

* trigger release ([#1422](https://github.com/onecx/onecx-portal-ui-libs/issues/1422)) ([75596b3](https://github.com/onecx/onecx-portal-ui-libs/commit/75596b319f6fd321c3917c5fb79d8903bd5c3a63))

## [9.0.0-rc.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0...v9.0.0-rc.1) (2026-05-11)

### ⚠ BREAKING CHANGES

* release v9 rc (#1418)

### Chores

* release v9 rc ([#1418](https://github.com/onecx/onecx-portal-ui-libs/issues/1418)) ([97bc7b9](https://github.com/onecx/onecx-portal-ui-libs/commit/97bc7b937c32c8e53f74a01c3241c31733600999))

## [8.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.999.0...v8.0.0) (2026-05-11)

### ⚠ BREAKING CHANGES

* release non-rc v8 (#1417)

### Features

* add aria label to p-selectbuttons ([#1260](https://github.com/onecx/onecx-portal-ui-libs/issues/1260)) ([6976c29](https://github.com/onecx/onecx-portal-ui-libs/commit/6976c295251d4666ecc332fa9ed8059012f38f32))
* add consent component ([#1172](https://github.com/onecx/onecx-portal-ui-libs/issues/1172)) ([5624dee](https://github.com/onecx/onecx-portal-ui-libs/commit/5624deed2fed6af542887151a2eefdabcf300c9a))
* add ensureProperty ([#1222](https://github.com/onecx/onecx-portal-ui-libs/issues/1222)) ([642ef28](https://github.com/onecx/onecx-portal-ui-libs/commit/642ef28e609d182dec3a067aa66438df11d42dcc))
* add expandable row to ocx data table - main ([#1329](https://github.com/onecx/onecx-portal-ui-libs/issues/1329)) ([c3de3a4](https://github.com/onecx/onecx-portal-ui-libs/commit/c3de3a48874c63df69e77b07ecd136edc579ebc3))
* add loading action to storybook ([#1220](https://github.com/onecx/onecx-portal-ui-libs/issues/1220)) ([4669b65](https://github.com/onecx/onecx-portal-ui-libs/commit/4669b653652d66949a5acfab00b677a9baa15969))
* add loading to pageHeader action button ([#1137](https://github.com/onecx/onecx-portal-ui-libs/issues/1137)) ([5a3e06d](https://github.com/onecx/onecx-portal-ui-libs/commit/5a3e06d91b3757102fecafb011b29b0ae01a74f4))
* add ngrx to onecx shared recommendation ([#1410](https://github.com/onecx/onecx-portal-ui-libs/issues/1410)) ([c72b7cf](https://github.com/onecx/onecx-portal-ui-libs/commit/c72b7cf760fbd4568da0761eb2bbe1012036ab80))
* add notification topic ([#1342](https://github.com/onecx/onecx-portal-ui-libs/issues/1342)) ([4890827](https://github.com/onecx/onecx-portal-ui-libs/commit/4890827da713d38fadf832187d23a14e53c911c0))
* Add property in group-by-count-diagram to display all labels ([#1157](https://github.com/onecx/onecx-portal-ui-libs/issues/1157)) ([b4220c4](https://github.com/onecx/onecx-portal-ui-libs/commit/b4220c454d2d2b7789c92b1d1bc7ba61e7f7084e))
* add routerLink to action buttons ([#1204](https://github.com/onecx/onecx-portal-ui-libs/issues/1204)) ([13ea646](https://github.com/onecx/onecx-portal-ui-libs/commit/13ea6463e3b290f7f9bc4cffbc108c559eec04d4))
* add shared recommendations function ([#1291](https://github.com/onecx/onecx-portal-ui-libs/issues/1291)) ([be3eda4](https://github.com/onecx/onecx-portal-ui-libs/commit/be3eda42432c0491a58c0abf3841de6b8e0f7da0))
* added and tested angular 19 to 20 ai migration prompt ([#1237](https://github.com/onecx/onecx-portal-ui-libs/issues/1237)) ([0ab43a1](https://github.com/onecx/onecx-portal-ui-libs/commit/0ab43a1ea768ee6b50621f22629bf0135f5a25af))
* added migration prompt and angular update guidance for angular 18-19 ([#1221](https://github.com/onecx/onecx-portal-ui-libs/issues/1221)) ([68a830b](https://github.com/onecx/onecx-portal-ui-libs/commit/68a830bfe7b3726130d21d3e421e0fd03c9670ef))
* added nx migration instructions ([#1243](https://github.com/onecx/onecx-portal-ui-libs/issues/1243)) ([d38b4c3](https://github.com/onecx/onecx-portal-ui-libs/commit/d38b4c36f7bce2217de29286dde35951e070a99f))
* adding logger ([#1168](https://github.com/onecx/onecx-portal-ui-libs/issues/1168)) ([16281fe](https://github.com/onecx/onecx-portal-ui-libs/commit/16281fe3a250cb6ed56ab1b1e2213ea9a7d807c2))
* apply advanced primeng overrides ([#1165](https://github.com/onecx/onecx-portal-ui-libs/issues/1165)) ([c7616e9](https://github.com/onecx/onecx-portal-ui-libs/commit/c7616e9363c26940c2ee2e68a0a5dd049799eade))
* bump node version in ci ([#1380](https://github.com/onecx/onecx-portal-ui-libs/issues/1380)) ([4972fd8](https://github.com/onecx/onecx-portal-ui-libs/commit/4972fd804d69d75a3dc8abe164b137f941d5e966))
* data to excel export ([#1245](https://github.com/onecx/onecx-portal-ui-libs/issues/1245)) ([353b7a3](https://github.com/onecx/onecx-portal-ui-libs/commit/353b7a30d82ea4990bc611667676110877e2ef6c))
* document v7 breaking changes ([#1174](https://github.com/onecx/onecx-portal-ui-libs/issues/1174)) ([809717e](https://github.com/onecx/onecx-portal-ui-libs/commit/809717eb1278744da11429ed798198a0829f3d5a))
* dynamic translations ([#1238](https://github.com/onecx/onecx-portal-ui-libs/issues/1238)) ([63cb00d](https://github.com/onecx/onecx-portal-ui-libs/commit/63cb00d5997e505ccc57a4595a2bcaf298576e51))
* icon service implementation ([#1210](https://github.com/onecx/onecx-portal-ui-libs/issues/1210)) ([77342e0](https://github.com/onecx/onecx-portal-ui-libs/commit/77342e0f617de27cb44c2ac69e918801c8612a62))
* linter rules ([#1163](https://github.com/onecx/onecx-portal-ui-libs/issues/1163)) ([d8d1dcf](https://github.com/onecx/onecx-portal-ui-libs/commit/d8d1dcf4ed499de536a3606295e52762f5e5e9ee))
* main-add visible keyboard focus for interactive elements ([#1175](https://github.com/onecx/onecx-portal-ui-libs/issues/1175)) ([8fa3c2b](https://github.com/onecx/onecx-portal-ui-libs/commit/8fa3c2b18f8368869dde4dd91c9a814027c79afc))
* move keycloak dependent auth logic to shell-auth ([#1106](https://github.com/onecx/onecx-portal-ui-libs/issues/1106)) ([12f5581](https://github.com/onecx/onecx-portal-ui-libs/commit/12f5581436433dd413d2ec899d1480574e9da866))
* new module federation ([#1279](https://github.com/onecx/onecx-portal-ui-libs/issues/1279)) ([a28c7e6](https://github.com/onecx/onecx-portal-ui-libs/commit/a28c7e69b4024397136d28a50ce9c859959ba20a))
* pTooltip to ocxTootip ([#1255](https://github.com/onecx/onecx-portal-ui-libs/issues/1255)) ([f803ab6](https://github.com/onecx/onecx-portal-ui-libs/commit/f803ab603132d5d3221c2e11260b80f870dd8b3d))
* react integration ([#1226](https://github.com/onecx/onecx-portal-ui-libs/issues/1226)) ([1aa9869](https://github.com/onecx/onecx-portal-ui-libs/commit/1aa9869c5d7cf2f501b529ce784085be0bfd78d2))
* remove topic publishers ([#1167](https://github.com/onecx/onecx-portal-ui-libs/issues/1167)) ([e809621](https://github.com/onecx/onecx-portal-ui-libs/commit/e809621bd5cd0b73b01429ba7cd8dda383a47d26))

### Bug Fixes

* [data-layout-selection]  a11y - view layout button ([#1268](https://github.com/onecx/onecx-portal-ui-libs/issues/1268)) ([5b55d21](https://github.com/onecx/onecx-portal-ui-libs/commit/5b55d21476a2d96bd5f75f02c6407c17c478d7a8))
* [data-list-grid] a11y - adjust role to make list sr readable ([#1278](https://github.com/onecx/onecx-portal-ui-libs/issues/1278)) ([a0803b3](https://github.com/onecx/onecx-portal-ui-libs/commit/a0803b3c559b541615a16db91663864c603cab9a))
* [filter-view] a11y - filter button ([#1271](https://github.com/onecx/onecx-portal-ui-libs/issues/1271)) ([24d600a](https://github.com/onecx/onecx-portal-ui-libs/commit/24d600a5078282ab26fe4424e1e21a8b2e62b2e2))
* [page-header]  a11y - adjust breadcrumb aria-label ([#1270](https://github.com/onecx/onecx-portal-ui-libs/issues/1270)) ([785f371](https://github.com/onecx/onecx-portal-ui-libs/commit/785f371d1d88916cd8edf57bf187b72666ec9f63))
* [search-header] a11y - announce no result for sr ([#1276](https://github.com/onecx/onecx-portal-ui-libs/issues/1276)) ([bdc8e96](https://github.com/onecx/onecx-portal-ui-libs/commit/bdc8e962a5809c2a56ac6c5f750009f619916b25))
* a11y for table ([#1345](https://github.com/onecx/onecx-portal-ui-libs/issues/1345)) ([c51a160](https://github.com/onecx/onecx-portal-ui-libs/commit/c51a160126aea2287c02ca1a3a82355418de185d))
* add aria hidden for decorative icons and add cursor for tooltip host ([#1338](https://github.com/onecx/onecx-portal-ui-libs/issues/1338)) ([c69afe0](https://github.com/onecx/onecx-portal-ui-libs/commit/c69afe01e98a1acd74ee2e24e91598866d123e5d))
* add getter setter for image topic ([#1241](https://github.com/onecx/onecx-portal-ui-libs/issues/1241)) ([50417cf](https://github.com/onecx/onecx-portal-ui-libs/commit/50417cf51bb04e94b241762789157c70012e7d00))
* add missing release jobs + skip existing packages ([#1415](https://github.com/onecx/onecx-portal-ui-libs/issues/1415)) ([6c55638](https://github.com/onecx/onecx-portal-ui-libs/commit/6c55638430445496fa6d303a952d1f901d7473de))
* added missing styleClass parameter to ContentContainerComponent storybook ([#1244](https://github.com/onecx/onecx-portal-ui-libs/issues/1244)) ([8d17db0](https://github.com/onecx/onecx-portal-ui-libs/commit/8d17db010b32f5b42964d6cecf177803d939b47e))
* adjust aria label for sort dropdown ([#1277](https://github.com/onecx/onecx-portal-ui-libs/issues/1277)) ([a3e659e](https://github.com/onecx/onecx-portal-ui-libs/commit/a3e659e30c9f4b8221e6b517fa1bf706fc33bc0f))
* angular 19 migration guide typos ([#1239](https://github.com/onecx/onecx-portal-ui-libs/issues/1239)) ([4d151e7](https://github.com/onecx/onecx-portal-ui-libs/commit/4d151e7a328ceeb7df96d334c16fcabaf1e4388b))
* angular material cdk container ([#1370](https://github.com/onecx/onecx-portal-ui-libs/issues/1370)) ([#1375](https://github.com/onecx/onecx-portal-ui-libs/issues/1375)) ([f22e22a](https://github.com/onecx/onecx-portal-ui-libs/commit/f22e22a1210c1c7235429c22e29c5234fcc0fa5d))
* build libraries differently after lib type change to module ([#1303](https://github.com/onecx/onecx-portal-ui-libs/issues/1303)) ([92eac54](https://github.com/onecx/onecx-portal-ui-libs/commit/92eac54d83d321bbaa774780becac54133fc69a3))
* changed window to globalThis in accelerator to be compatible with node ([#1311](https://github.com/onecx/onecx-portal-ui-libs/issues/1311)) ([2804437](https://github.com/onecx/onecx-portal-ui-libs/commit/28044370465803b1b44e5b89bee50e229c9986d8))
* chart overflow hidden issue ([#1247](https://github.com/onecx/onecx-portal-ui-libs/issues/1247)) ([b0bad23](https://github.com/onecx/onecx-portal-ui-libs/commit/b0bad231437a21a6254dc9d78ce86b0671669a7b))
* correct typos ([#1235](https://github.com/onecx/onecx-portal-ui-libs/issues/1235)) ([8942c14](https://github.com/onecx/onecx-portal-ui-libs/commit/8942c14a4cf519064f5142e76a4e5183d4c81b64))
* data-table row selection now re-render ([#1223](https://github.com/onecx/onecx-portal-ui-libs/issues/1223)) ([7fd6310](https://github.com/onecx/onecx-portal-ui-libs/commit/7fd63105246637013851c6daa8c01fc3e028256f))
* export parameters service ([#1159](https://github.com/onecx/onecx-portal-ui-libs/issues/1159)) ([66f90cc](https://github.com/onecx/onecx-portal-ui-libs/commit/66f90cca168b4c0783dbb45e6e514ab951ed73d5))
* external nx links not working in migration guides ([#1299](https://github.com/onecx/onecx-portal-ui-libs/issues/1299)) ([aa9918c](https://github.com/onecx/onecx-portal-ui-libs/commit/aa9918c9c43ad719aac39a05ef3f018dfa138836))
* fix topic publish ([#1197](https://github.com/onecx/onecx-portal-ui-libs/issues/1197)) ([717b61d](https://github.com/onecx/onecx-portal-ui-libs/commit/717b61df50f02895bbaaa34e734bcaa000f537cd))
* fixed data-list-grid component image card overflow ([#1250](https://github.com/onecx/onecx-portal-ui-libs/issues/1250)) ([67dbbe2](https://github.com/onecx/onecx-portal-ui-libs/commit/67dbbe25019962750277fcf8e9c66f5697375864))
* floatlabel and placeholder issue fixed ([#1352](https://github.com/onecx/onecx-portal-ui-libs/issues/1352)) ([7181187](https://github.com/onecx/onecx-portal-ui-libs/commit/7181187c9df0269b8c8bb16e1933526f39fa6df2))
* improve-keycloak ([#1389](https://github.com/onecx/onecx-portal-ui-libs/issues/1389)) ([bbd5642](https://github.com/onecx/onecx-portal-ui-libs/commit/bbd564297a47af379ecb643355b6aa296bce1030))
* Improved Token Interceptor Timing. ([#1136](https://github.com/onecx/onecx-portal-ui-libs/issues/1136)) ([2e856d6](https://github.com/onecx/onecx-portal-ui-libs/commit/2e856d6ce3cae65c785cfa37d15d794dda7f8ed3))
* isolate topics + fallback ([#1179](https://github.com/onecx/onecx-portal-ui-libs/issues/1179)) ([c2f703c](https://github.com/onecx/onecx-portal-ui-libs/commit/c2f703ce96b8bbe65692f38d7e65b91a470abb12))
* isolate topics to tab ([#1173](https://github.com/onecx/onecx-portal-ui-libs/issues/1173)) ([86284ef](https://github.com/onecx/onecx-portal-ui-libs/commit/86284ef1b4198ecc44936554abb992cb0d3ed622))
* loading-indicator-directive & loading-indicator-component ([#1287](https://github.com/onecx/onecx-portal-ui-libs/issues/1287)) ([#1292](https://github.com/onecx/onecx-portal-ui-libs/issues/1292)) ([aa7bca1](https://github.com/onecx/onecx-portal-ui-libs/commit/aa7bca120121027930f854a58da86975661ae295))
* main reset pagination on data change ([#1215](https://github.com/onecx/onecx-portal-ui-libs/issues/1215)) ([75fb43a](https://github.com/onecx/onecx-portal-ui-libs/commit/75fb43a4742676438087b196d5fea613aa4f5098))
* migration step added and fixed error in styles import from angular-accelerator ([#1218](https://github.com/onecx/onecx-portal-ui-libs/issues/1218)) ([eb5529b](https://github.com/onecx/onecx-portal-ui-libs/commit/eb5529bddf60789518ef9ab478155abe5938b965))
* missing translation handler returns key instead of throwing errors ([#1289](https://github.com/onecx/onecx-portal-ui-libs/issues/1289)) ([0bc8243](https://github.com/onecx/onecx-portal-ui-libs/commit/0bc8243ae3b93320f84ab62e4d41f1458336f87b))
* package configs ([#1416](https://github.com/onecx/onecx-portal-ui-libs/issues/1416)) ([75ec7db](https://github.com/onecx/onecx-portal-ui-libs/commit/75ec7db63efb05c9d53cd3fa9f9f3e7be961e11a))
* portal-page-componenent resolves the value first ([#1233](https://github.com/onecx/onecx-portal-ui-libs/issues/1233)) ([5f524ef](https://github.com/onecx/onecx-portal-ui-libs/commit/5f524ef0751cbedf18570277ce69601315f85f8b))
* primng translation in search header ([#1290](https://github.com/onecx/onecx-portal-ui-libs/issues/1290)) ([f7ae940](https://github.com/onecx/onecx-portal-ui-libs/commit/f7ae9402a2f483edaf249a16f8ce3f67c9092123))
* restrict migration in renovate branches to avoid renovate branch push loop ([#1402](https://github.com/onecx/onecx-portal-ui-libs/issues/1402)) ([9c2b425](https://github.com/onecx/onecx-portal-ui-libs/commit/9c2b4253fc5fbf132c2e39770f28d1dfb2dc1595))
* revert platform id fix v8 ([b35de11](https://github.com/onecx/onecx-portal-ui-libs/commit/b35de11e629f188f13ba52266b836f1bd97973f8))
* search-header-component resolves value first ([#1229](https://github.com/onecx/onecx-portal-ui-libs/issues/1229)) ([dfcf9e8](https://github.com/onecx/onecx-portal-ui-libs/commit/dfcf9e8616d973283afe7afe98cad3e862d2a077))
* separated component import updates in 18 -> 19 migration ([#1252](https://github.com/onecx/onecx-portal-ui-libs/issues/1252)) ([cfa01ca](https://github.com/onecx/onecx-portal-ui-libs/commit/cfa01cab179efe9e7d6b7b8d2b8a15bb0cbf8bc7))

### Chores

* add empty lib placeholder ([16c641d](https://github.com/onecx/onecx-portal-ui-libs/commit/16c641dd19765049905a839a6f2e63dc189ea152))
* add v7 release config ([#1145](https://github.com/onecx/onecx-portal-ui-libs/issues/1145)) ([46c11d3](https://github.com/onecx/onecx-portal-ui-libs/commit/46c11d3390d4ec28f54c28621034d711601f2e80))
* Angular 21 update ([#1149](https://github.com/onecx/onecx-portal-ui-libs/issues/1149)) ([458e7b8](https://github.com/onecx/onecx-portal-ui-libs/commit/458e7b86e1e0b9a077bf509126f9312e1c9f56fc))
* bump sub package angular version + storybook ([#1262](https://github.com/onecx/onecx-portal-ui-libs/issues/1262)) ([dd9cb2c](https://github.com/onecx/onecx-portal-ui-libs/commit/dd9cb2c5a841faebaee198057204067d2efac3de))
* create effect to manage uri params ([#1205](https://github.com/onecx/onecx-portal-ui-libs/issues/1205)) ([84c808e](https://github.com/onecx/onecx-portal-ui-libs/commit/84c808eddb120adc25f7d073205bcf3d21caf8c3))
* fix CVEs ([#1164](https://github.com/onecx/onecx-portal-ui-libs/issues/1164)) ([624620c](https://github.com/onecx/onecx-portal-ui-libs/commit/624620ca5602f23aa142c4247ef7a14720a8b58d))
* increase test coverage ([#1155](https://github.com/onecx/onecx-portal-ui-libs/issues/1155)) ([5f5aa37](https://github.com/onecx/onecx-portal-ui-libs/commit/5f5aa37ae0a634adec1929d90802d49b7e52912d))
* release non-rc v8 ([#1417](https://github.com/onecx/onecx-portal-ui-libs/issues/1417)) ([52c7ba6](https://github.com/onecx/onecx-portal-ui-libs/commit/52c7ba6de4155316da2a21578b6b282c81e9a18a))
* **release:** -v8.0.0-rc.1 [skip ci] ([c0caa0e](https://github.com/onecx/onecx-portal-ui-libs/commit/c0caa0e3ff3939ae38d137f9953d9b3b0086545e)), closes [#1144](https://github.com/onecx/onecx-portal-ui-libs/issues/1144)
* **release:** -v8.0.0-rc.10 [skip ci] ([8c9e6c0](https://github.com/onecx/onecx-portal-ui-libs/commit/8c9e6c06057649e2b02433ca92d8847e310860a7))
* **release:** -v8.0.0-rc.11 [skip ci] ([78af6df](https://github.com/onecx/onecx-portal-ui-libs/commit/78af6dffd782194da9d95014dcb6438dabbd5f6b))
* **release:** -v8.0.0-rc.12 [skip ci] ([ebccff5](https://github.com/onecx/onecx-portal-ui-libs/commit/ebccff51e52aba485a97f55206fcd6fa0931f11e))
* **release:** -v8.0.0-rc.2 [skip ci] ([27107ff](https://github.com/onecx/onecx-portal-ui-libs/commit/27107ffffb94b938c42611417c137d6e27d5fe05))
* **release:** -v8.0.0-rc.3 [skip ci] ([c7e030b](https://github.com/onecx/onecx-portal-ui-libs/commit/c7e030b13cf74bdbe1e7fb0f9bc838f15c41a9b8))
* **release:** -v8.0.0-rc.4 [skip ci] ([a95fad9](https://github.com/onecx/onecx-portal-ui-libs/commit/a95fad93a9594a817b18766c9a7128a69bae984e))
* **release:** -v8.0.0-rc.5 [skip ci] ([814a325](https://github.com/onecx/onecx-portal-ui-libs/commit/814a32525e4efcb308ac471c20493e5bf7db28ac))
* **release:** -v8.0.0-rc.6 [skip ci] ([0173672](https://github.com/onecx/onecx-portal-ui-libs/commit/0173672da930dff7d040a15850ddd5243e72cc8c))
* **release:** -v8.0.0-rc.7 [skip ci] ([7c33701](https://github.com/onecx/onecx-portal-ui-libs/commit/7c3370135f4545e810edd3e032555b2760f7e6d2))
* **release:** -v8.0.0-rc.8 [skip ci] ([4f76e74](https://github.com/onecx/onecx-portal-ui-libs/commit/4f76e74d8a6907f40b5d41f50a5af4a08320a8df))
* **release:** -v8.0.0-rc.9 [skip ci] ([c997879](https://github.com/onecx/onecx-portal-ui-libs/commit/c997879530a4d2fdbb05014a7671d5abe6f68de9))
* remove nx migration and related files, dirs and dependencies ([#1359](https://github.com/onecx/onecx-portal-ui-libs/issues/1359)) ([6e7200e](https://github.com/onecx/onecx-portal-ui-libs/commit/6e7200e29364a02ff01941d8ffa5b72c4a93d207))
* switch to accelarator and integration-interface from commonjs to module ([#1286](https://github.com/onecx/onecx-portal-ui-libs/issues/1286)) ([703ffe7](https://github.com/onecx/onecx-portal-ui-libs/commit/703ffe735ce3f8854d533c00ec0138f4a64b7346))

### Refactoring

* add LIB_NAME ([#1249](https://github.com/onecx/onecx-portal-ui-libs/issues/1249)) ([0c6f2a6](https://github.com/onecx/onecx-portal-ui-libs/commit/0c6f2a6e286063bbb03cbbac04d5743aee397c4d))
* made nx dependencies optional ([#1335](https://github.com/onecx/onecx-portal-ui-libs/issues/1335)) v8 ([#1348](https://github.com/onecx/onecx-portal-ui-libs/issues/1348)) ([2b790d4](https://github.com/onecx/onecx-portal-ui-libs/commit/2b790d414d9dd085c50a1bf45471be504cc5f03e))
* migrate storybook to v10 ([#1148](https://github.com/onecx/onecx-portal-ui-libs/issues/1148)) ([cf5d605](https://github.com/onecx/onecx-portal-ui-libs/commit/cf5d605112138639714456d6c5147d8f820b5f3f))
* refactor copilot-instructions ([#1274](https://github.com/onecx/onecx-portal-ui-libs/issues/1274)) ([f190b0c](https://github.com/onecx/onecx-portal-ui-libs/commit/f190b0cc2bb6cd9b4c5b03f2e4c90b61771dffdf))
* rename tooltip file ([#1314](https://github.com/onecx/onecx-portal-ui-libs/issues/1314)) ([7bbd301](https://github.com/onecx/onecx-portal-ui-libs/commit/7bbd301be78842d0c8e288c9199aa0d6640dfb2d))

## [8.0.0-rc.12](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.11...v8.0.0-rc.12) (2026-05-11)

### Bug Fixes

* add missing release jobs + skip existing packages ([#1415](https://github.com/onecx/onecx-portal-ui-libs/issues/1415)) ([6c55638](https://github.com/onecx/onecx-portal-ui-libs/commit/6c55638430445496fa6d303a952d1f901d7473de))
* package configs ([#1416](https://github.com/onecx/onecx-portal-ui-libs/issues/1416)) ([75ec7db](https://github.com/onecx/onecx-portal-ui-libs/commit/75ec7db63efb05c9d53cd3fa9f9f3e7be961e11a))

## [8.0.0-rc.11](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.10...v8.0.0-rc.11) (2026-05-11)

### Features

* add ngrx to onecx shared recommendation ([#1410](https://github.com/onecx/onecx-portal-ui-libs/issues/1410)) ([c72b7cf](https://github.com/onecx/onecx-portal-ui-libs/commit/c72b7cf760fbd4568da0761eb2bbe1012036ab80))
* new module federation ([#1279](https://github.com/onecx/onecx-portal-ui-libs/issues/1279)) ([a28c7e6](https://github.com/onecx/onecx-portal-ui-libs/commit/a28c7e69b4024397136d28a50ce9c859959ba20a))

## [8.0.0-rc.10](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.9...v8.0.0-rc.10) (2026-05-07)

### Features

* add expandable row to ocx data table - main ([#1329](https://github.com/onecx/onecx-portal-ui-libs/issues/1329)) ([c3de3a4](https://github.com/onecx/onecx-portal-ui-libs/commit/c3de3a48874c63df69e77b07ecd136edc579ebc3))
* add notification topic ([#1342](https://github.com/onecx/onecx-portal-ui-libs/issues/1342)) ([4890827](https://github.com/onecx/onecx-portal-ui-libs/commit/4890827da713d38fadf832187d23a14e53c911c0))
* bump node version in ci ([#1380](https://github.com/onecx/onecx-portal-ui-libs/issues/1380)) ([4972fd8](https://github.com/onecx/onecx-portal-ui-libs/commit/4972fd804d69d75a3dc8abe164b137f941d5e966))
* data to excel export ([#1245](https://github.com/onecx/onecx-portal-ui-libs/issues/1245)) ([353b7a3](https://github.com/onecx/onecx-portal-ui-libs/commit/353b7a30d82ea4990bc611667676110877e2ef6c))
* react integration ([#1226](https://github.com/onecx/onecx-portal-ui-libs/issues/1226)) ([1aa9869](https://github.com/onecx/onecx-portal-ui-libs/commit/1aa9869c5d7cf2f501b529ce784085be0bfd78d2))

### Bug Fixes

* a11y for table ([#1345](https://github.com/onecx/onecx-portal-ui-libs/issues/1345)) ([c51a160](https://github.com/onecx/onecx-portal-ui-libs/commit/c51a160126aea2287c02ca1a3a82355418de185d))
* add aria hidden for decorative icons and add cursor for tooltip host ([#1338](https://github.com/onecx/onecx-portal-ui-libs/issues/1338)) ([c69afe0](https://github.com/onecx/onecx-portal-ui-libs/commit/c69afe01e98a1acd74ee2e24e91598866d123e5d))
* angular material cdk container ([#1370](https://github.com/onecx/onecx-portal-ui-libs/issues/1370)) ([#1375](https://github.com/onecx/onecx-portal-ui-libs/issues/1375)) ([f22e22a](https://github.com/onecx/onecx-portal-ui-libs/commit/f22e22a1210c1c7235429c22e29c5234fcc0fa5d))
* changed window to globalThis in accelerator to be compatible with node ([#1311](https://github.com/onecx/onecx-portal-ui-libs/issues/1311)) ([2804437](https://github.com/onecx/onecx-portal-ui-libs/commit/28044370465803b1b44e5b89bee50e229c9986d8))
* floatlabel and placeholder issue fixed ([#1352](https://github.com/onecx/onecx-portal-ui-libs/issues/1352)) ([7181187](https://github.com/onecx/onecx-portal-ui-libs/commit/7181187c9df0269b8c8bb16e1933526f39fa6df2))
* improve-keycloak ([#1389](https://github.com/onecx/onecx-portal-ui-libs/issues/1389)) ([bbd5642](https://github.com/onecx/onecx-portal-ui-libs/commit/bbd564297a47af379ecb643355b6aa296bce1030))
* restrict migration in renovate branches to avoid renovate branch push loop ([#1402](https://github.com/onecx/onecx-portal-ui-libs/issues/1402)) ([9c2b425](https://github.com/onecx/onecx-portal-ui-libs/commit/9c2b4253fc5fbf132c2e39770f28d1dfb2dc1595))
* revert platform id fix v8 ([b35de11](https://github.com/onecx/onecx-portal-ui-libs/commit/b35de11e629f188f13ba52266b836f1bd97973f8))

### Chores

* add empty lib placeholder ([16c641d](https://github.com/onecx/onecx-portal-ui-libs/commit/16c641dd19765049905a839a6f2e63dc189ea152))
* remove nx migration and related files, dirs and dependencies ([#1359](https://github.com/onecx/onecx-portal-ui-libs/issues/1359)) ([6e7200e](https://github.com/onecx/onecx-portal-ui-libs/commit/6e7200e29364a02ff01941d8ffa5b72c4a93d207))

### Refactoring

* made nx dependencies optional ([#1335](https://github.com/onecx/onecx-portal-ui-libs/issues/1335)) v8 ([#1348](https://github.com/onecx/onecx-portal-ui-libs/issues/1348)) ([2b790d4](https://github.com/onecx/onecx-portal-ui-libs/commit/2b790d414d9dd085c50a1bf45471be504cc5f03e))
* refactor copilot-instructions ([#1274](https://github.com/onecx/onecx-portal-ui-libs/issues/1274)) ([f190b0c](https://github.com/onecx/onecx-portal-ui-libs/commit/f190b0cc2bb6cd9b4c5b03f2e4c90b61771dffdf))
* rename tooltip file ([#1314](https://github.com/onecx/onecx-portal-ui-libs/issues/1314)) ([7bbd301](https://github.com/onecx/onecx-portal-ui-libs/commit/7bbd301be78842d0c8e288c9199aa0d6640dfb2d))

## [8.0.0-rc.9](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.8...v8.0.0-rc.9) (2026-03-20)

### Features

* add shared recommendations function ([#1291](https://github.com/onecx/onecx-portal-ui-libs/issues/1291)) ([be3eda4](https://github.com/onecx/onecx-portal-ui-libs/commit/be3eda42432c0491a58c0abf3841de6b8e0f7da0))

## [8.0.0-rc.8](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.7...v8.0.0-rc.8) (2026-03-20)

### Features

* pTooltip to ocxTootip ([#1255](https://github.com/onecx/onecx-portal-ui-libs/issues/1255)) ([f803ab6](https://github.com/onecx/onecx-portal-ui-libs/commit/f803ab603132d5d3221c2e11260b80f870dd8b3d))

### Bug Fixes

* [data-layout-selection]  a11y - view layout button ([#1268](https://github.com/onecx/onecx-portal-ui-libs/issues/1268)) ([5b55d21](https://github.com/onecx/onecx-portal-ui-libs/commit/5b55d21476a2d96bd5f75f02c6407c17c478d7a8))
* [data-list-grid] a11y - adjust role to make list sr readable ([#1278](https://github.com/onecx/onecx-portal-ui-libs/issues/1278)) ([a0803b3](https://github.com/onecx/onecx-portal-ui-libs/commit/a0803b3c559b541615a16db91663864c603cab9a))
* [filter-view] a11y - filter button ([#1271](https://github.com/onecx/onecx-portal-ui-libs/issues/1271)) ([24d600a](https://github.com/onecx/onecx-portal-ui-libs/commit/24d600a5078282ab26fe4424e1e21a8b2e62b2e2))
* [page-header]  a11y - adjust breadcrumb aria-label ([#1270](https://github.com/onecx/onecx-portal-ui-libs/issues/1270)) ([785f371](https://github.com/onecx/onecx-portal-ui-libs/commit/785f371d1d88916cd8edf57bf187b72666ec9f63))
* [search-header] a11y - announce no result for sr ([#1276](https://github.com/onecx/onecx-portal-ui-libs/issues/1276)) ([bdc8e96](https://github.com/onecx/onecx-portal-ui-libs/commit/bdc8e962a5809c2a56ac6c5f750009f619916b25))
* adjust aria label for sort dropdown ([#1277](https://github.com/onecx/onecx-portal-ui-libs/issues/1277)) ([a3e659e](https://github.com/onecx/onecx-portal-ui-libs/commit/a3e659e30c9f4b8221e6b517fa1bf706fc33bc0f))
* build libraries differently after lib type change to module ([#1303](https://github.com/onecx/onecx-portal-ui-libs/issues/1303)) ([92eac54](https://github.com/onecx/onecx-portal-ui-libs/commit/92eac54d83d321bbaa774780becac54133fc69a3))
* external nx links not working in migration guides ([#1299](https://github.com/onecx/onecx-portal-ui-libs/issues/1299)) ([aa9918c](https://github.com/onecx/onecx-portal-ui-libs/commit/aa9918c9c43ad719aac39a05ef3f018dfa138836))
* loading-indicator-directive & loading-indicator-component ([#1287](https://github.com/onecx/onecx-portal-ui-libs/issues/1287)) ([#1292](https://github.com/onecx/onecx-portal-ui-libs/issues/1292)) ([aa7bca1](https://github.com/onecx/onecx-portal-ui-libs/commit/aa7bca120121027930f854a58da86975661ae295))
* missing translation handler returns key instead of throwing errors ([#1289](https://github.com/onecx/onecx-portal-ui-libs/issues/1289)) ([0bc8243](https://github.com/onecx/onecx-portal-ui-libs/commit/0bc8243ae3b93320f84ab62e4d41f1458336f87b))
* primng translation in search header ([#1290](https://github.com/onecx/onecx-portal-ui-libs/issues/1290)) ([f7ae940](https://github.com/onecx/onecx-portal-ui-libs/commit/f7ae9402a2f483edaf249a16f8ce3f67c9092123))

## [8.0.0-rc.7](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.6...v8.0.0-rc.7) (2026-03-13)

### Features

* main-add visible keyboard focus for interactive elements ([#1175](https://github.com/onecx/onecx-portal-ui-libs/issues/1175)) ([8fa3c2b](https://github.com/onecx/onecx-portal-ui-libs/commit/8fa3c2b18f8368869dde4dd91c9a814027c79afc))

### Chores

* switch to accelarator and integration-interface from commonjs to module ([#1286](https://github.com/onecx/onecx-portal-ui-libs/issues/1286)) ([703ffe7](https://github.com/onecx/onecx-portal-ui-libs/commit/703ffe735ce3f8854d533c00ec0138f4a64b7346))

## [8.0.0-rc.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.5...v8.0.0-rc.6) (2026-03-06)

### Bug Fixes

* chart overflow hidden issue ([#1247](https://github.com/onecx/onecx-portal-ui-libs/issues/1247)) ([b0bad23](https://github.com/onecx/onecx-portal-ui-libs/commit/b0bad231437a21a6254dc9d78ce86b0671669a7b))

## [8.0.0-rc.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.4...v8.0.0-rc.5) (2026-03-05)

### Features

* add aria label to p-selectbuttons ([#1260](https://github.com/onecx/onecx-portal-ui-libs/issues/1260)) ([6976c29](https://github.com/onecx/onecx-portal-ui-libs/commit/6976c295251d4666ecc332fa9ed8059012f38f32))
* add consent component ([#1172](https://github.com/onecx/onecx-portal-ui-libs/issues/1172)) ([5624dee](https://github.com/onecx/onecx-portal-ui-libs/commit/5624deed2fed6af542887151a2eefdabcf300c9a))
* add ensureProperty ([#1222](https://github.com/onecx/onecx-portal-ui-libs/issues/1222)) ([642ef28](https://github.com/onecx/onecx-portal-ui-libs/commit/642ef28e609d182dec3a067aa66438df11d42dcc))
* add loading action to storybook ([#1220](https://github.com/onecx/onecx-portal-ui-libs/issues/1220)) ([4669b65](https://github.com/onecx/onecx-portal-ui-libs/commit/4669b653652d66949a5acfab00b677a9baa15969))
* add loading to pageHeader action button ([#1137](https://github.com/onecx/onecx-portal-ui-libs/issues/1137)) ([5a3e06d](https://github.com/onecx/onecx-portal-ui-libs/commit/5a3e06d91b3757102fecafb011b29b0ae01a74f4))
* add routerLink to action buttons ([#1204](https://github.com/onecx/onecx-portal-ui-libs/issues/1204)) ([13ea646](https://github.com/onecx/onecx-portal-ui-libs/commit/13ea6463e3b290f7f9bc4cffbc108c559eec04d4))
* added and tested angular 19 to 20 ai migration prompt ([#1237](https://github.com/onecx/onecx-portal-ui-libs/issues/1237)) ([0ab43a1](https://github.com/onecx/onecx-portal-ui-libs/commit/0ab43a1ea768ee6b50621f22629bf0135f5a25af))
* added migration prompt and angular update guidance for angular 18-19 ([#1221](https://github.com/onecx/onecx-portal-ui-libs/issues/1221)) ([68a830b](https://github.com/onecx/onecx-portal-ui-libs/commit/68a830bfe7b3726130d21d3e421e0fd03c9670ef))
* added nx migration instructions ([#1243](https://github.com/onecx/onecx-portal-ui-libs/issues/1243)) ([d38b4c3](https://github.com/onecx/onecx-portal-ui-libs/commit/d38b4c36f7bce2217de29286dde35951e070a99f))
* apply advanced primeng overrides ([#1165](https://github.com/onecx/onecx-portal-ui-libs/issues/1165)) ([c7616e9](https://github.com/onecx/onecx-portal-ui-libs/commit/c7616e9363c26940c2ee2e68a0a5dd049799eade))
* document v7 breaking changes ([#1174](https://github.com/onecx/onecx-portal-ui-libs/issues/1174)) ([809717e](https://github.com/onecx/onecx-portal-ui-libs/commit/809717eb1278744da11429ed798198a0829f3d5a))
* dynamic translations ([#1238](https://github.com/onecx/onecx-portal-ui-libs/issues/1238)) ([63cb00d](https://github.com/onecx/onecx-portal-ui-libs/commit/63cb00d5997e505ccc57a4595a2bcaf298576e51))
* icon service implementation ([#1210](https://github.com/onecx/onecx-portal-ui-libs/issues/1210)) ([77342e0](https://github.com/onecx/onecx-portal-ui-libs/commit/77342e0f617de27cb44c2ac69e918801c8612a62))
* linter rules ([#1163](https://github.com/onecx/onecx-portal-ui-libs/issues/1163)) ([d8d1dcf](https://github.com/onecx/onecx-portal-ui-libs/commit/d8d1dcf4ed499de536a3606295e52762f5e5e9ee))
* move keycloak dependent auth logic to shell-auth ([#1106](https://github.com/onecx/onecx-portal-ui-libs/issues/1106)) ([12f5581](https://github.com/onecx/onecx-portal-ui-libs/commit/12f5581436433dd413d2ec899d1480574e9da866))

### Bug Fixes

* add getter setter for image topic ([#1241](https://github.com/onecx/onecx-portal-ui-libs/issues/1241)) ([50417cf](https://github.com/onecx/onecx-portal-ui-libs/commit/50417cf51bb04e94b241762789157c70012e7d00))
* added missing styleClass parameter to ContentContainerComponent storybook ([#1244](https://github.com/onecx/onecx-portal-ui-libs/issues/1244)) ([8d17db0](https://github.com/onecx/onecx-portal-ui-libs/commit/8d17db010b32f5b42964d6cecf177803d939b47e))
* angular 19 migration guide typos ([#1239](https://github.com/onecx/onecx-portal-ui-libs/issues/1239)) ([4d151e7](https://github.com/onecx/onecx-portal-ui-libs/commit/4d151e7a328ceeb7df96d334c16fcabaf1e4388b))
* correct typos ([#1235](https://github.com/onecx/onecx-portal-ui-libs/issues/1235)) ([8942c14](https://github.com/onecx/onecx-portal-ui-libs/commit/8942c14a4cf519064f5142e76a4e5183d4c81b64))
* data-table row selection now re-render ([#1223](https://github.com/onecx/onecx-portal-ui-libs/issues/1223)) ([7fd6310](https://github.com/onecx/onecx-portal-ui-libs/commit/7fd63105246637013851c6daa8c01fc3e028256f))
* fixed data-list-grid component image card overflow ([#1250](https://github.com/onecx/onecx-portal-ui-libs/issues/1250)) ([67dbbe2](https://github.com/onecx/onecx-portal-ui-libs/commit/67dbbe25019962750277fcf8e9c66f5697375864))
* main reset pagination on data change ([#1215](https://github.com/onecx/onecx-portal-ui-libs/issues/1215)) ([75fb43a](https://github.com/onecx/onecx-portal-ui-libs/commit/75fb43a4742676438087b196d5fea613aa4f5098))
* migration step added and fixed error in styles import from angular-accelerator ([#1218](https://github.com/onecx/onecx-portal-ui-libs/issues/1218)) ([eb5529b](https://github.com/onecx/onecx-portal-ui-libs/commit/eb5529bddf60789518ef9ab478155abe5938b965))
* portal-page-componenent resolves the value first ([#1233](https://github.com/onecx/onecx-portal-ui-libs/issues/1233)) ([5f524ef](https://github.com/onecx/onecx-portal-ui-libs/commit/5f524ef0751cbedf18570277ce69601315f85f8b))
* search-header-component resolves value first ([#1229](https://github.com/onecx/onecx-portal-ui-libs/issues/1229)) ([dfcf9e8](https://github.com/onecx/onecx-portal-ui-libs/commit/dfcf9e8616d973283afe7afe98cad3e862d2a077))
* separated component import updates in 18 -> 19 migration ([#1252](https://github.com/onecx/onecx-portal-ui-libs/issues/1252)) ([cfa01ca](https://github.com/onecx/onecx-portal-ui-libs/commit/cfa01cab179efe9e7d6b7b8d2b8a15bb0cbf8bc7))

### Chores

* Angular 21 update ([#1149](https://github.com/onecx/onecx-portal-ui-libs/issues/1149)) ([458e7b8](https://github.com/onecx/onecx-portal-ui-libs/commit/458e7b86e1e0b9a077bf509126f9312e1c9f56fc))
* bump sub package angular version + storybook ([#1262](https://github.com/onecx/onecx-portal-ui-libs/issues/1262)) ([dd9cb2c](https://github.com/onecx/onecx-portal-ui-libs/commit/dd9cb2c5a841faebaee198057204067d2efac3de))
* create effect to manage uri params ([#1205](https://github.com/onecx/onecx-portal-ui-libs/issues/1205)) ([84c808e](https://github.com/onecx/onecx-portal-ui-libs/commit/84c808eddb120adc25f7d073205bcf3d21caf8c3))
* fix CVEs ([#1164](https://github.com/onecx/onecx-portal-ui-libs/issues/1164)) ([624620c](https://github.com/onecx/onecx-portal-ui-libs/commit/624620ca5602f23aa142c4247ef7a14720a8b58d))

### Refactoring

* add LIB_NAME ([#1249](https://github.com/onecx/onecx-portal-ui-libs/issues/1249)) ([0c6f2a6](https://github.com/onecx/onecx-portal-ui-libs/commit/0c6f2a6e286063bbb03cbbac04d5743aee397c4d))

## [8.0.0-rc.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.3...v8.0.0-rc.4) (2026-02-02)

### Bug Fixes

* fix topic publish ([#1197](https://github.com/onecx/onecx-portal-ui-libs/issues/1197)) ([717b61d](https://github.com/onecx/onecx-portal-ui-libs/commit/717b61df50f02895bbaaa34e734bcaa000f537cd))

## [8.0.0-rc.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.2...v8.0.0-rc.3) (2026-01-30)

### Bug Fixes

* isolate topics + fallback ([#1179](https://github.com/onecx/onecx-portal-ui-libs/issues/1179)) ([c2f703c](https://github.com/onecx/onecx-portal-ui-libs/commit/c2f703ce96b8bbe65692f38d7e65b91a470abb12))

## [8.0.0-rc.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v8.0.0-rc.1...v8.0.0-rc.2) (2026-01-30)

### Features

* Add property in group-by-count-diagram to display all labels ([#1157](https://github.com/onecx/onecx-portal-ui-libs/issues/1157)) ([b4220c4](https://github.com/onecx/onecx-portal-ui-libs/commit/b4220c454d2d2b7789c92b1d1bc7ba61e7f7084e))
* adding logger ([#1168](https://github.com/onecx/onecx-portal-ui-libs/issues/1168)) ([16281fe](https://github.com/onecx/onecx-portal-ui-libs/commit/16281fe3a250cb6ed56ab1b1e2213ea9a7d807c2))
* remove topic publishers ([#1167](https://github.com/onecx/onecx-portal-ui-libs/issues/1167)) ([e809621](https://github.com/onecx/onecx-portal-ui-libs/commit/e809621bd5cd0b73b01429ba7cd8dda383a47d26))

### Bug Fixes

* export parameters service ([#1159](https://github.com/onecx/onecx-portal-ui-libs/issues/1159)) ([66f90cc](https://github.com/onecx/onecx-portal-ui-libs/commit/66f90cca168b4c0783dbb45e6e514ab951ed73d5))
* Improved Token Interceptor Timing. ([#1136](https://github.com/onecx/onecx-portal-ui-libs/issues/1136)) ([2e856d6](https://github.com/onecx/onecx-portal-ui-libs/commit/2e856d6ce3cae65c785cfa37d15d794dda7f8ed3))
* isolate topics to tab ([#1173](https://github.com/onecx/onecx-portal-ui-libs/issues/1173)) ([86284ef](https://github.com/onecx/onecx-portal-ui-libs/commit/86284ef1b4198ecc44936554abb992cb0d3ed622))

### Chores

* add v7 release config ([#1145](https://github.com/onecx/onecx-portal-ui-libs/issues/1145)) ([46c11d3](https://github.com/onecx/onecx-portal-ui-libs/commit/46c11d3390d4ec28f54c28621034d711601f2e80))
* increase test coverage ([#1155](https://github.com/onecx/onecx-portal-ui-libs/issues/1155)) ([5f5aa37](https://github.com/onecx/onecx-portal-ui-libs/commit/5f5aa37ae0a634adec1929d90802d49b7e52912d))

### Refactoring

* migrate storybook to v10 ([#1148](https://github.com/onecx/onecx-portal-ui-libs/issues/1148)) ([cf5d605](https://github.com/onecx/onecx-portal-ui-libs/commit/cf5d605112138639714456d6c5147d8f820b5f3f))

## [8.0.0-rc.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.9999.0...v8.0.0-rc.1) (2026-01-13)

### ⚠ BREAKING CHANGES

* release v8 rc (#1144)

### Chores

* release v8 rc ([#1144](https://github.com/onecx/onecx-portal-ui-libs/issues/1144)) ([46d4b11](https://github.com/onecx/onecx-portal-ui-libs/commit/46d4b1187bca46ff635076167ef24363971c83b9))
* **release:** -v7.0.0 [skip ci] ([03980ce](https://github.com/onecx/onecx-portal-ui-libs/commit/03980ce23909daf67117fd3b4e72035fb8a60c74)), closes [#1143](https://github.com/onecx/onecx-portal-ui-libs/issues/1143) [#974](https://github.com/onecx/onecx-portal-ui-libs/issues/974)

## [7.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.999.0...v7.0.0) (2026-01-13)

### ⚠ BREAKING CHANGES

* increase major version (#1143)
* increase major version (#974)

### Features

* add context for data-mfe-element attribute ([#1040](https://github.com/onecx/onecx-portal-ui-libs/issues/1040)) ([0765f00](https://github.com/onecx/onecx-portal-ui-libs/commit/0765f00812251b0fdb153e1ceed458a5ba7ea863))
* add elementName to appId injectable ([#1029](https://github.com/onecx/onecx-portal-ui-libs/issues/1029)) ([#1031](https://github.com/onecx/onecx-portal-ui-libs/issues/1031)) ([147984b](https://github.com/onecx/onecx-portal-ui-libs/commit/147984bdc6b9b4a4a01141818d262f5bc025f860))
* add primeng theme library ([#986](https://github.com/onecx/onecx-portal-ui-libs/issues/986)) ([5a3d8b1](https://github.com/onecx/onecx-portal-ui-libs/commit/5a3d8b12e597fe90a22bf3a0ef5b586ad4a03a87))
* change communication of topic to BroadcastChannel ([#1091](https://github.com/onecx/onecx-portal-ui-libs/issues/1091)) ([27b9275](https://github.com/onecx/onecx-portal-ui-libs/commit/27b9275b0e8a28edf23adcce6bef2c94ad82978d))
* core startup service to test shell with apps ([#982](https://github.com/onecx/onecx-portal-ui-libs/issues/982)) ([f50972e](https://github.com/onecx/onecx-portal-ui-libs/commit/f50972e407494b59e57a54113f8ce08fd6f951d6))
* create ngrx-integration-interface lib + add StoreConnectorServices ([#985](https://github.com/onecx/onecx-portal-ui-libs/issues/985)) ([6efec78](https://github.com/onecx/onecx-portal-ui-libs/commit/6efec78964e87e66a8a4c42e21d05fc58935613e))
* guards synchronization ([#990](https://github.com/onecx/onecx-portal-ui-libs/issues/990)) ([5d478b8](https://github.com/onecx/onecx-portal-ui-libs/commit/5d478b8fd7d20526c7bccc657e82fa707dc3c343))
* image service in libs ([#1092](https://github.com/onecx/onecx-portal-ui-libs/issues/1092)) ([2475594](https://github.com/onecx/onecx-portal-ui-libs/commit/2475594d9be54ad7bc764e73f488276b4fccfa2e))
* init slot group component ([#994](https://github.com/onecx/onecx-portal-ui-libs/issues/994)) ([167fb77](https://github.com/onecx/onecx-portal-ui-libs/commit/167fb778526e8d08ea0a633ba5a5b26ed1c08201))
* menu improvements v7 ([#972](https://github.com/onecx/onecx-portal-ui-libs/issues/972)) ([b17d234](https://github.com/onecx/onecx-portal-ui-libs/commit/b17d234d8e987c847524450971701ccaa39386a9))
* remove rc div from slot ([#1055](https://github.com/onecx/onecx-portal-ui-libs/issues/1055)) ([eef41dd](https://github.com/onecx/onecx-portal-ui-libs/commit/eef41dd1a12039749131e1df32b2af68e650cd38))
* remove shell-core ([#996](https://github.com/onecx/onecx-portal-ui-libs/issues/996)) ([f3b149d](https://github.com/onecx/onecx-portal-ui-libs/commit/f3b149d0abd3e2948fba16d1339ea2ab80e585da))
* resized event topic with slot update capability ([#1042](https://github.com/onecx/onecx-portal-ui-libs/issues/1042)) ([6b71347](https://github.com/onecx/onecx-portal-ui-libs/commit/6b713470d410fbc1746f37c026e6f33c3b4a30af))

### Bug Fixes

* add missing application-config to export ([#995](https://github.com/onecx/onecx-portal-ui-libs/issues/995)) ([2d250e5](https://github.com/onecx/onecx-portal-ui-libs/commit/2d250e53fabca2e85ddeabfdb9f8ae3317e3ea10))
* broadcast channel for read and publish ([#1099](https://github.com/onecx/onecx-portal-ui-libs/issues/1099)) ([9b5a6f8](https://github.com/onecx/onecx-portal-ui-libs/commit/9b5a6f879c1170f220da3d48710d6dccf8f36806))
* checkbox in table correctly visually highlighted across pagination ([#1028](https://github.com/onecx/onecx-portal-ui-libs/issues/1028)) ([#1033](https://github.com/onecx/onecx-portal-ui-libs/issues/1033)) ([3d5e2cc](https://github.com/onecx/onecx-portal-ui-libs/commit/3d5e2cc503b341f26284061f5d1e5f4e0a37e2bd))
* conditional statement added for SearchHeader buttons to be read left to right when order is reversed ([#1054](https://github.com/onecx/onecx-portal-ui-libs/issues/1054)) ([be25868](https://github.com/onecx/onecx-portal-ui-libs/commit/be25868bcccbeab69ebbcf04279e9dc684aff008))
* DataListGridSorting dropdownOptions showing options where sortable is set to false ([#1057](https://github.com/onecx/onecx-portal-ui-libs/issues/1057)) ([ee8c6f6](https://github.com/onecx/onecx-portal-ui-libs/commit/ee8c6f69038ca0eb8fc6ab7242a8713d7da314d6))
* ensure RCs are in order in slot component ([#1083](https://github.com/onecx/onecx-portal-ui-libs/issues/1083)) ([4062c0c](https://github.com/onecx/onecx-portal-ui-libs/commit/4062c0c55510b7b42df2c2123e24c6e938558eee))
* Fixed the default tooltip for sort action in interactive-data-view table header ([#1065](https://github.com/onecx/onecx-portal-ui-libs/issues/1065)) ([13e78fb](https://github.com/onecx/onecx-portal-ui-libs/commit/13e78fba827d363ab68cbd7a44884caa3acbde18))
* footer not visible ([#991](https://github.com/onecx/onecx-portal-ui-libs/issues/991)) ([e105249](https://github.com/onecx/onecx-portal-ui-libs/commit/e1052494cdffd6023856c9d1071b268f9c2cc39e))
* onecx body overflow ([#992](https://github.com/onecx/onecx-portal-ui-libs/issues/992)) ([40750b3](https://github.com/onecx/onecx-portal-ui-libs/commit/40750b31ecd9783052436feae039d5d6ddcbae26))
* P002271-11775 - Fix Translation configuration to support multiple translation sets ([#1067](https://github.com/onecx/onecx-portal-ui-libs/issues/1067)) ([67f9ac5](https://github.com/onecx/onecx-portal-ui-libs/commit/67f9ac5997a3139f3a869d19d033ac20a28f30ed))
* Portal Page Widget height fix ([#1051](https://github.com/onecx/onecx-portal-ui-libs/issues/1051)) ([91f5760](https://github.com/onecx/onecx-portal-ui-libs/commit/91f5760a53d91d5f25cd80defc05907b62289957))
* release config with dummy channel ([#973](https://github.com/onecx/onecx-portal-ui-libs/issues/973)) ([e4c6834](https://github.com/onecx/onecx-portal-ui-libs/commit/e4c68349b905a240a9603e10f5edf917dfe6d756))
* release pipeline for new npm requirements ([#1070](https://github.com/onecx/onecx-portal-ui-libs/issues/1070)) ([9927139](https://github.com/onecx/onecx-portal-ui-libs/commit/99271395b65132cb8a043109ce66962710adaace))
* remove nx-release ([#1129](https://github.com/onecx/onecx-portal-ui-libs/issues/1129)) ([eeb356b](https://github.com/onecx/onecx-portal-ui-libs/commit/eeb356b5a7aab831aa86ea14a1fbfd08804dc084))
* rename properties of slotgroup event ([#1039](https://github.com/onecx/onecx-portal-ui-libs/issues/1039)) ([c8cb452](https://github.com/onecx/onecx-portal-ui-libs/commit/c8cb45236016baf55449149851cc1076818e0578))
* renaming implementation-details to module-federation ([9a9d958](https://github.com/onecx/onecx-portal-ui-libs/commit/9a9d95870f134138a6c79b6bc256b6a7fd84654c))
* resolve storybook issues in v7 ([#1107](https://github.com/onecx/onecx-portal-ui-libs/issues/1107)) ([1d832cd](https://github.com/onecx/onecx-portal-ui-libs/commit/1d832cd5306fe51e7b08869d8c09ddaa8ed735e6))
* scope primeng overrides correctly ([#1068](https://github.com/onecx/onecx-portal-ui-libs/issues/1068)) ([#1069](https://github.com/onecx/onecx-portal-ui-libs/issues/1069)) ([104fb8a](https://github.com/onecx/onecx-portal-ui-libs/commit/104fb8a569c958adff909e7ec72be297c2324bcd))
* Search results are now communicated to AT. ([#1118](https://github.com/onecx/onecx-portal-ui-libs/issues/1118)) ([1b45b69](https://github.com/onecx/onecx-portal-ui-libs/commit/1b45b69b65c9fbe32a39432fd65574deb38d5829))
* shell footer container style ([#993](https://github.com/onecx/onecx-portal-ui-libs/issues/993)) ([78a0bdd](https://github.com/onecx/onecx-portal-ui-libs/commit/78a0bdd56e638d1fce11b67f1401dd339a9b0290))
* simplify and fix sb deployment and related warnings ([#1139](https://github.com/onecx/onecx-portal-ui-libs/issues/1139)) ([66706a8](https://github.com/onecx/onecx-portal-ui-libs/commit/66706a86cce9451aca65f730aef24d73a711b347))
* slot code smells ([#1086](https://github.com/onecx/onecx-portal-ui-libs/issues/1086)) ([c84509e](https://github.com/onecx/onecx-portal-ui-libs/commit/c84509ef71b8a812af133c879afd326ffb3a1e4a))
* slot component creates RCs once ([#1142](https://github.com/onecx/onecx-portal-ui-libs/issues/1142)) ([1882abc](https://github.com/onecx/onecx-portal-ui-libs/commit/1882abc12be0f133484f6dc8c8f82d1644826dcb))
* sonar-project typo ([#1027](https://github.com/onecx/onecx-portal-ui-libs/issues/1027)) ([0fcbc5f](https://github.com/onecx/onecx-portal-ui-libs/commit/0fcbc5fd5f6fc629c7d5bc9a9c5c0b957d5a75a5))
* store connector services ([#1012](https://github.com/onecx/onecx-portal-ui-libs/issues/1012)) ([298919a](https://github.com/onecx/onecx-portal-ui-libs/commit/298919a53be2885d83065100ecaf5970a922d8bf))
* topic usage tests setup ([#1095](https://github.com/onecx/onecx-portal-ui-libs/issues/1095)) ([0ba68ba](https://github.com/onecx/onecx-portal-ui-libs/commit/0ba68ba8c4f34230446f5a00c1a905e3ee482269))
* update npm to latest on release pipeline ([#1071](https://github.com/onecx/onecx-portal-ui-libs/issues/1071)) ([aab446f](https://github.com/onecx/onecx-portal-ui-libs/commit/aab446f33de7c64ecbe84e6d7597143b6b6bf9ad))

### Chores

* add repository info to each library ([#1075](https://github.com/onecx/onecx-portal-ui-libs/issues/1075)) ([c427d6f](https://github.com/onecx/onecx-portal-ui-libs/commit/c427d6fc7375eb778d1f4784d85b578b79fddf52))
* angular 20 update ([#1010](https://github.com/onecx/onecx-portal-ui-libs/issues/1010)) ([65c2a08](https://github.com/onecx/onecx-portal-ui-libs/commit/65c2a084a4ab415dec4b2a9308047204dc245450))
* Configure Renovate ([#1001](https://github.com/onecx/onecx-portal-ui-libs/issues/1001)) ([9cf8db4](https://github.com/onecx/onecx-portal-ui-libs/commit/9cf8db4c01f710aa2de649013f6228d96fa31b49))
* **deps:** Update Root DevDependencies ([#1003](https://github.com/onecx/onecx-portal-ui-libs/issues/1003)) ([b6efdb9](https://github.com/onecx/onecx-portal-ui-libs/commit/b6efdb9e35fe0c2fc1f9eeb0b0fa8e58423fe2b5))
* Improve FakeTopic to not cast it in tests ([#1121](https://github.com/onecx/onecx-portal-ui-libs/issues/1121)) ([0bdb9e2](https://github.com/onecx/onecx-portal-ui-libs/commit/0bdb9e2e3c88d804d6ecaa2a17cf3366f1d6990b))
* increase major version ([#1143](https://github.com/onecx/onecx-portal-ui-libs/issues/1143)) ([893b8c3](https://github.com/onecx/onecx-portal-ui-libs/commit/893b8c35a5e4f2ac1165b5840f31b7a2b02253bd))
* increase major version ([#974](https://github.com/onecx/onecx-portal-ui-libs/issues/974)) ([4af544a](https://github.com/onecx/onecx-portal-ui-libs/commit/4af544a443f43084a59c442755906f2dac0e089f))
* log npm version after install ([#1073](https://github.com/onecx/onecx-portal-ui-libs/issues/1073)) ([f71ac73](https://github.com/onecx/onecx-portal-ui-libs/commit/f71ac7306e726c6d0ca3331c0bd10b28b53ae2a3))
* **release:** -v7.0.0-rc.1 [skip ci] ([50ad8c3](https://github.com/onecx/onecx-portal-ui-libs/commit/50ad8c35fc7865a36f19f5c687cb8923e39b5aa8)), closes [#974](https://github.com/onecx/onecx-portal-ui-libs/issues/974)
* **release:** -v7.0.0-rc.10 [skip ci] ([9c41a59](https://github.com/onecx/onecx-portal-ui-libs/commit/9c41a59509c05e18219c27ce356867b7a84d9181))
* **release:** -v7.0.0-rc.11 [skip ci] ([be8bc45](https://github.com/onecx/onecx-portal-ui-libs/commit/be8bc45daf091c0f6d034e97bb07bfbbf4cd1dc8))
* **release:** -v7.0.0-rc.12 [skip ci] ([bad51cb](https://github.com/onecx/onecx-portal-ui-libs/commit/bad51cbbaf1957a4823f522efc84a0f5d1ba23ee))
* **release:** -v7.0.0-rc.13 [skip ci] ([d0895e6](https://github.com/onecx/onecx-portal-ui-libs/commit/d0895e6b95ff6f1543454378078b9e866838e17a))
* **release:** -v7.0.0-rc.14 [skip ci] ([275722c](https://github.com/onecx/onecx-portal-ui-libs/commit/275722c914f18e6a42484a85094767c807c2d490))
* **release:** -v7.0.0-rc.2 [skip ci] ([8c23f64](https://github.com/onecx/onecx-portal-ui-libs/commit/8c23f64b3749609fb0b7bc95471d142bbf82f147))
* **release:** -v7.0.0-rc.3 [skip ci] ([aa3995b](https://github.com/onecx/onecx-portal-ui-libs/commit/aa3995b10e56a79bc508866a5f784ef8865c505e))
* **release:** -v7.0.0-rc.4 [skip ci] ([8eb62f8](https://github.com/onecx/onecx-portal-ui-libs/commit/8eb62f8772d850c7dbf78267f4b5c28893033e93))
* **release:** -v7.0.0-rc.5 [skip ci] ([ab86404](https://github.com/onecx/onecx-portal-ui-libs/commit/ab8640472a95ccdc0e101f6dd1e8676b03b5122d))
* **release:** -v7.0.0-rc.6 [skip ci] ([6e67c5d](https://github.com/onecx/onecx-portal-ui-libs/commit/6e67c5d2ef63089b0df8362dfbc5f6fef75c5a54))
* **release:** -v7.0.0-rc.7 [skip ci] ([e4d616e](https://github.com/onecx/onecx-portal-ui-libs/commit/e4d616e3593f78c92fccf24816b517c190fe63e2))
* **release:** -v7.0.0-rc.8 [skip ci] ([31a5c22](https://github.com/onecx/onecx-portal-ui-libs/commit/31a5c2261fab5e680842ea878d20c4505be19eac))
* **release:** -v7.0.0-rc.9 [skip ci] ([f6be8dd](https://github.com/onecx/onecx-portal-ui-libs/commit/f6be8ddc0b7f743a9fc8610acb693d3fb4266b4b))
* remove integration-tests library from portal-libs ([#1015](https://github.com/onecx/onecx-portal-ui-libs/issues/1015)) ([153639f](https://github.com/onecx/onecx-portal-ui-libs/commit/153639f9c8b60376852728b9741af893b9e0dcba))
* replace npm publish executor ([#1074](https://github.com/onecx/onecx-portal-ui-libs/issues/1074)) ([a22d6d2](https://github.com/onecx/onecx-portal-ui-libs/commit/a22d6d259f3ada0e043744985cda23a00a49bf09))
* upgrade node to 22 ([#1034](https://github.com/onecx/onecx-portal-ui-libs/issues/1034)) ([0318f4b](https://github.com/onecx/onecx-portal-ui-libs/commit/0318f4bdc22be7b675406a29c9e12a69d4faae81))

### Refactoring

* only deploy storybook on push to main and v* ([#1130](https://github.com/onecx/onecx-portal-ui-libs/issues/1130)) ([89ec57f](https://github.com/onecx/onecx-portal-ui-libs/commit/89ec57f5b91d984c5271b0b00c76f5729901f99a))
* removed timers ([#1043](https://github.com/onecx/onecx-portal-ui-libs/issues/1043)) ([23833a2](https://github.com/onecx/onecx-portal-ui-libs/commit/23833a24bcaa8cfafca5e17444219d38377f083b))
* upgrade storybook dependencies ([#1133](https://github.com/onecx/onecx-portal-ui-libs/issues/1133)) ([65b428f](https://github.com/onecx/onecx-portal-ui-libs/commit/65b428f019f42c2e01250dcc821a184be7580073))

## [7.0.0-rc.14](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.13...v7.0.0-rc.14) (2026-01-02)

### Features

* image service in libs ([#1092](https://github.com/onecx/onecx-portal-ui-libs/issues/1092)) ([2475594](https://github.com/onecx/onecx-portal-ui-libs/commit/2475594d9be54ad7bc764e73f488276b4fccfa2e))

### Bug Fixes

* renaming implementation-details to module-federation ([9a9d958](https://github.com/onecx/onecx-portal-ui-libs/commit/9a9d95870f134138a6c79b6bc256b6a7fd84654c))

## [7.0.0-rc.13](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.12...v7.0.0-rc.13) (2025-12-18)

### Bug Fixes

* broadcast channel for read and publish ([#1099](https://github.com/onecx/onecx-portal-ui-libs/issues/1099)) ([9b5a6f8](https://github.com/onecx/onecx-portal-ui-libs/commit/9b5a6f879c1170f220da3d48710d6dccf8f36806))

## [7.0.0-rc.12](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.11...v7.0.0-rc.12) (2025-12-18)

### Features

* change communication of topic to BroadcastChannel ([#1091](https://github.com/onecx/onecx-portal-ui-libs/issues/1091)) ([27b9275](https://github.com/onecx/onecx-portal-ui-libs/commit/27b9275b0e8a28edf23adcce6bef2c94ad82978d))

### Bug Fixes

* ensure RCs are in order in slot component ([#1083](https://github.com/onecx/onecx-portal-ui-libs/issues/1083)) ([4062c0c](https://github.com/onecx/onecx-portal-ui-libs/commit/4062c0c55510b7b42df2c2123e24c6e938558eee))
* slot code smells ([#1086](https://github.com/onecx/onecx-portal-ui-libs/issues/1086)) ([c84509e](https://github.com/onecx/onecx-portal-ui-libs/commit/c84509ef71b8a812af133c879afd326ffb3a1e4a))
* topic usage tests setup ([#1095](https://github.com/onecx/onecx-portal-ui-libs/issues/1095)) ([0ba68ba](https://github.com/onecx/onecx-portal-ui-libs/commit/0ba68ba8c4f34230446f5a00c1a905e3ee482269))

## [7.0.0-rc.11](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.10...v7.0.0-rc.11) (2025-12-15)

### Features

* remove rc div from slot ([#1055](https://github.com/onecx/onecx-portal-ui-libs/issues/1055)) ([eef41dd](https://github.com/onecx/onecx-portal-ui-libs/commit/eef41dd1a12039749131e1df32b2af68e650cd38))

### Bug Fixes

* conditional statement added for SearchHeader buttons to be read left to right when order is reversed ([#1054](https://github.com/onecx/onecx-portal-ui-libs/issues/1054)) ([be25868](https://github.com/onecx/onecx-portal-ui-libs/commit/be25868bcccbeab69ebbcf04279e9dc684aff008))
* DataListGridSorting dropdownOptions showing options where sortable is set to false ([#1057](https://github.com/onecx/onecx-portal-ui-libs/issues/1057)) ([ee8c6f6](https://github.com/onecx/onecx-portal-ui-libs/commit/ee8c6f69038ca0eb8fc6ab7242a8713d7da314d6))
* Fixed the default tooltip for sort action in interactive-data-view table header ([#1065](https://github.com/onecx/onecx-portal-ui-libs/issues/1065)) ([13e78fb](https://github.com/onecx/onecx-portal-ui-libs/commit/13e78fba827d363ab68cbd7a44884caa3acbde18))
* P002271-11775 - Fix Translation configuration to support multiple translation sets ([#1067](https://github.com/onecx/onecx-portal-ui-libs/issues/1067)) ([67f9ac5](https://github.com/onecx/onecx-portal-ui-libs/commit/67f9ac5997a3139f3a869d19d033ac20a28f30ed))
* Portal Page Widget height fix ([#1051](https://github.com/onecx/onecx-portal-ui-libs/issues/1051)) ([91f5760](https://github.com/onecx/onecx-portal-ui-libs/commit/91f5760a53d91d5f25cd80defc05907b62289957))
* release pipeline for new npm requirements ([#1070](https://github.com/onecx/onecx-portal-ui-libs/issues/1070)) ([9927139](https://github.com/onecx/onecx-portal-ui-libs/commit/99271395b65132cb8a043109ce66962710adaace))
* scope primeng overrides correctly ([#1068](https://github.com/onecx/onecx-portal-ui-libs/issues/1068)) ([#1069](https://github.com/onecx/onecx-portal-ui-libs/issues/1069)) ([104fb8a](https://github.com/onecx/onecx-portal-ui-libs/commit/104fb8a569c958adff909e7ec72be297c2324bcd))
* update npm to latest on release pipeline ([#1071](https://github.com/onecx/onecx-portal-ui-libs/issues/1071)) ([aab446f](https://github.com/onecx/onecx-portal-ui-libs/commit/aab446f33de7c64ecbe84e6d7597143b6b6bf9ad))

### Chores

* add repository info to each library ([#1075](https://github.com/onecx/onecx-portal-ui-libs/issues/1075)) ([c427d6f](https://github.com/onecx/onecx-portal-ui-libs/commit/c427d6fc7375eb778d1f4784d85b578b79fddf52))
* log npm version after install ([#1073](https://github.com/onecx/onecx-portal-ui-libs/issues/1073)) ([f71ac73](https://github.com/onecx/onecx-portal-ui-libs/commit/f71ac7306e726c6d0ca3331c0bd10b28b53ae2a3))
* replace npm publish executor ([#1074](https://github.com/onecx/onecx-portal-ui-libs/issues/1074)) ([a22d6d2](https://github.com/onecx/onecx-portal-ui-libs/commit/a22d6d259f3ada0e043744985cda23a00a49bf09))

### Refactoring

* removed timers ([#1043](https://github.com/onecx/onecx-portal-ui-libs/issues/1043)) ([23833a2](https://github.com/onecx/onecx-portal-ui-libs/commit/23833a24bcaa8cfafca5e17444219d38377f083b))

## [7.0.0-rc.10](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.9...v7.0.0-rc.10) (2025-12-01)

### Features

* resized event topic with slot update capability ([#1042](https://github.com/onecx/onecx-portal-ui-libs/issues/1042)) ([6b71347](https://github.com/onecx/onecx-portal-ui-libs/commit/6b713470d410fbc1746f37c026e6f33c3b4a30af))

## [7.0.0-rc.9](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.8...v7.0.0-rc.9) (2025-11-26)

### Features

* add context for data-mfe-element attribute ([#1040](https://github.com/onecx/onecx-portal-ui-libs/issues/1040)) ([0765f00](https://github.com/onecx/onecx-portal-ui-libs/commit/0765f00812251b0fdb153e1ceed458a5ba7ea863))

### Bug Fixes

* rename properties of slotgroup event ([#1039](https://github.com/onecx/onecx-portal-ui-libs/issues/1039)) ([c8cb452](https://github.com/onecx/onecx-portal-ui-libs/commit/c8cb45236016baf55449149851cc1076818e0578))

## [7.0.0-rc.8](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.7...v7.0.0-rc.8) (2025-11-21)

### Features

* add elementName to appId injectable ([#1029](https://github.com/onecx/onecx-portal-ui-libs/issues/1029)) ([#1031](https://github.com/onecx/onecx-portal-ui-libs/issues/1031)) ([147984b](https://github.com/onecx/onecx-portal-ui-libs/commit/147984bdc6b9b4a4a01141818d262f5bc025f860))
* create ngrx-integration-interface lib + add StoreConnectorServices ([#985](https://github.com/onecx/onecx-portal-ui-libs/issues/985)) ([6efec78](https://github.com/onecx/onecx-portal-ui-libs/commit/6efec78964e87e66a8a4c42e21d05fc58935613e))
* guards synchronization ([#990](https://github.com/onecx/onecx-portal-ui-libs/issues/990)) ([5d478b8](https://github.com/onecx/onecx-portal-ui-libs/commit/5d478b8fd7d20526c7bccc657e82fa707dc3c343))

### Bug Fixes

* checkbox in table correctly visually highlighted across pagination ([#1028](https://github.com/onecx/onecx-portal-ui-libs/issues/1028)) ([#1033](https://github.com/onecx/onecx-portal-ui-libs/issues/1033)) ([3d5e2cc](https://github.com/onecx/onecx-portal-ui-libs/commit/3d5e2cc503b341f26284061f5d1e5f4e0a37e2bd))
* sonar-project typo ([#1027](https://github.com/onecx/onecx-portal-ui-libs/issues/1027)) ([0fcbc5f](https://github.com/onecx/onecx-portal-ui-libs/commit/0fcbc5fd5f6fc629c7d5bc9a9c5c0b957d5a75a5))
* store connector services ([#1012](https://github.com/onecx/onecx-portal-ui-libs/issues/1012)) ([298919a](https://github.com/onecx/onecx-portal-ui-libs/commit/298919a53be2885d83065100ecaf5970a922d8bf))

### Chores

* Configure Renovate ([#1001](https://github.com/onecx/onecx-portal-ui-libs/issues/1001)) ([9cf8db4](https://github.com/onecx/onecx-portal-ui-libs/commit/9cf8db4c01f710aa2de649013f6228d96fa31b49))
* **deps:** Update Root DevDependencies ([#1003](https://github.com/onecx/onecx-portal-ui-libs/issues/1003)) ([b6efdb9](https://github.com/onecx/onecx-portal-ui-libs/commit/b6efdb9e35fe0c2fc1f9eeb0b0fa8e58423fe2b5))
* remove integration-tests library from portal-libs ([#1015](https://github.com/onecx/onecx-portal-ui-libs/issues/1015)) ([153639f](https://github.com/onecx/onecx-portal-ui-libs/commit/153639f9c8b60376852728b9741af893b9e0dcba))
* upgrade node to 22 ([#1034](https://github.com/onecx/onecx-portal-ui-libs/issues/1034)) ([0318f4b](https://github.com/onecx/onecx-portal-ui-libs/commit/0318f4bdc22be7b675406a29c9e12a69d4faae81))

## [7.0.0-rc.7](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.6...v7.0.0-rc.7) (2025-10-30)

### Features

* remove shell-core ([#996](https://github.com/onecx/onecx-portal-ui-libs/issues/996)) ([f3b149d](https://github.com/onecx/onecx-portal-ui-libs/commit/f3b149d0abd3e2948fba16d1339ea2ab80e585da))

### Bug Fixes

* add missing application-config to export ([#995](https://github.com/onecx/onecx-portal-ui-libs/issues/995)) ([2d250e5](https://github.com/onecx/onecx-portal-ui-libs/commit/2d250e53fabca2e85ddeabfdb9f8ae3317e3ea10))

## [7.0.0-rc.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.5...v7.0.0-rc.6) (2025-10-22)

### Features

* add primeng theme library ([#986](https://github.com/onecx/onecx-portal-ui-libs/issues/986)) ([5a3d8b1](https://github.com/onecx/onecx-portal-ui-libs/commit/5a3d8b12e597fe90a22bf3a0ef5b586ad4a03a87))
* init slot group component ([#994](https://github.com/onecx/onecx-portal-ui-libs/issues/994)) ([167fb77](https://github.com/onecx/onecx-portal-ui-libs/commit/167fb778526e8d08ea0a633ba5a5b26ed1c08201))

## [7.0.0-rc.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.4...v7.0.0-rc.5) (2025-10-21)

### Bug Fixes

* shell footer container style ([#993](https://github.com/onecx/onecx-portal-ui-libs/issues/993)) ([78a0bdd](https://github.com/onecx/onecx-portal-ui-libs/commit/78a0bdd56e638d1fce11b67f1401dd339a9b0290))

## [7.0.0-rc.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.3...v7.0.0-rc.4) (2025-10-20)

### Bug Fixes

* onecx body overflow ([#992](https://github.com/onecx/onecx-portal-ui-libs/issues/992)) ([40750b3](https://github.com/onecx/onecx-portal-ui-libs/commit/40750b31ecd9783052436feae039d5d6ddcbae26))

## [7.0.0-rc.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.2...v7.0.0-rc.3) (2025-10-20)

### Features

* core startup service to test shell with apps ([#982](https://github.com/onecx/onecx-portal-ui-libs/issues/982)) ([f50972e](https://github.com/onecx/onecx-portal-ui-libs/commit/f50972e407494b59e57a54113f8ce08fd6f951d6))

### Bug Fixes

* footer not visible ([#991](https://github.com/onecx/onecx-portal-ui-libs/issues/991)) ([e105249](https://github.com/onecx/onecx-portal-ui-libs/commit/e1052494cdffd6023856c9d1071b268f9c2cc39e))

## [7.0.0-rc.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v7.0.0-rc.1...v7.0.0-rc.2) (2025-10-09)

### Features

* menu improvements v7 ([#972](https://github.com/onecx/onecx-portal-ui-libs/issues/972)) ([b17d234](https://github.com/onecx/onecx-portal-ui-libs/commit/b17d234d8e987c847524450971701ccaa39386a9))

## [7.0.0-rc.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.999.0...v7.0.0-rc.1) (2025-10-07)

### ⚠ BREAKING CHANGES

* increase major version (#974)

### Bug Fixes

* release config with dummy channel ([#973](https://github.com/onecx/onecx-portal-ui-libs/issues/973)) ([e4c6834](https://github.com/onecx/onecx-portal-ui-libs/commit/e4c68349b905a240a9603e10f5edf917dfe6d756))

### Chores

* increase major version ([#974](https://github.com/onecx/onecx-portal-ui-libs/issues/974)) ([4af544a](https://github.com/onecx/onecx-portal-ui-libs/commit/4af544a443f43084a59c442755906f2dac0e089f))

## [6.8.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.8.0...v6.8.1) (2025-09-23)

### Bug Fixes

* add original css to created style tags ([#946](https://github.com/onecx/onecx-portal-ui-libs/issues/946)) ([5388958](https://github.com/onecx/onecx-portal-ui-libs/commit/53889586260a1f8c8cc45dc1451e1264228ff84e))
* **ci:** temporarily disable dependabot auto merge ([#953](https://github.com/onecx/onecx-portal-ui-libs/issues/953)) ([5da891b](https://github.com/onecx/onecx-portal-ui-libs/commit/5da891b38439095cae692d1f6a522fc12c587cc7))
* fix import-meta link in error message ([#952](https://github.com/onecx/onecx-portal-ui-libs/issues/952)) ([cf7d60d](https://github.com/onecx/onecx-portal-ui-libs/commit/cf7d60d0ac8a2ec586af02e1eea2bc0b9fa4c2cb))

### Chores

* **deps-dev:** bump @semantic-release/release-notes-generator ([#937](https://github.com/onecx/onecx-portal-ui-libs/issues/937)) ([ea454e3](https://github.com/onecx/onecx-portal-ui-libs/commit/ea454e3e7971871365c0e794eda13863605a03ac))
* **deps-dev:** bump @swc/core from 1.12.14 to 1.13.5 ([#941](https://github.com/onecx/onecx-portal-ui-libs/issues/941)) ([8a4877c](https://github.com/onecx/onecx-portal-ui-libs/commit/8a4877c96fd7457036595b2ec5ec2ef172476473))

## [6.8.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.7.0...v6.8.0) (2025-09-10)

### Features

* dependabot should ignore major versions, should also check v5 branch ([#900](https://github.com/onecx/onecx-portal-ui-libs/issues/900)) ([5f368eb](https://github.com/onecx/onecx-portal-ui-libs/commit/5f368ebc7af3dbec521aec90259b5fb289a76df4))

### Bug Fixes

* parse scss file ([#906](https://github.com/onecx/onecx-portal-ui-libs/issues/906)) ([c2dbb09](https://github.com/onecx/onecx-portal-ui-libs/commit/c2dbb09692205dc9fefd5013957d85dcde79e2ef))
* permission handling v6 ([#924](https://github.com/onecx/onecx-portal-ui-libs/issues/924)) ([e03184a](https://github.com/onecx/onecx-portal-ui-libs/commit/e03184a0aaa5fb7ea0e8b4deda13f868ece40240))
* permissions in storybooks ([#925](https://github.com/onecx/onecx-portal-ui-libs/issues/925)) ([dd1ff37](https://github.com/onecx/onecx-portal-ui-libs/commit/dd1ff3782d1c57f8e062725103878fd4bee78f1d))
* select all col no results row wrong colspan ([#920](https://github.com/onecx/onecx-portal-ui-libs/issues/920)) ([fa7cb44](https://github.com/onecx/onecx-portal-ui-libs/commit/fa7cb4492e06029e03a46379640de917458b46dd))
* sonar settings, as well as sonar coverage reports ([#903](https://github.com/onecx/onecx-portal-ui-libs/issues/903)) ([b0525d2](https://github.com/onecx/onecx-portal-ui-libs/commit/b0525d24e216d9a880a48c4f7ba7fd300e7434ae))

### Chores

* **deps-dev:** bump @types/node from 24.0.14 to 24.3.1 ([#910](https://github.com/onecx/onecx-portal-ui-libs/issues/910)) ([94da13a](https://github.com/onecx/onecx-portal-ui-libs/commit/94da13a756043f955a1715b8d5d4101146474af0))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#915](https://github.com/onecx/onecx-portal-ui-libs/issues/915)) ([31b85ff](https://github.com/onecx/onecx-portal-ui-libs/commit/31b85ff6524a4cd7a9ba3506194f5bdc15ea2186))
* **deps-dev:** bump msw from 2.10.2 to 2.11.1 ([#909](https://github.com/onecx/onecx-portal-ui-libs/issues/909)) ([814dda7](https://github.com/onecx/onecx-portal-ui-libs/commit/814dda749c214348222d693c91e55ca5baaddd6e))
* **deps-dev:** bump ts-jest from 29.4.0 to 29.4.1 ([#917](https://github.com/onecx/onecx-portal-ui-libs/issues/917)) ([e68b0a8](https://github.com/onecx/onecx-portal-ui-libs/commit/e68b0a8bf6203b17ed6d064026031940d8c26122))

## [6.7.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.6.0...v6.7.0) (2025-08-28)

### Features

* theme service migrations ([#887](https://github.com/onecx/onecx-portal-ui-libs/issues/887)) ([24d7389](https://github.com/onecx/onecx-portal-ui-libs/commit/24d73892b823fe09a6af69a2f8af725463510b84))

### Bug Fixes

* add missing release option for build-migrations buildTarget ([#899](https://github.com/onecx/onecx-portal-ui-libs/issues/899)) ([bb008ce](https://github.com/onecx/onecx-portal-ui-libs/commit/bb008ce93b5a335102c1024c5ce44b0bb35ea732))
* add sonar-pr to main branch to fix workflow_run trigger for sonar ([#884](https://github.com/onecx/onecx-portal-ui-libs/issues/884)) ([d96f19f](https://github.com/onecx/onecx-portal-ui-libs/commit/d96f19ffa88321b8bbd2b1175b18696ce66bb45b))

## [6.6.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.5.3...v6.6.0) (2025-08-26)

### Features

* v6 multi language support ([#885](https://github.com/onecx/onecx-portal-ui-libs/issues/885)) ([a765075](https://github.com/onecx/onecx-portal-ui-libs/commit/a76507579ce81e84f3af398d822ff51691ab8e75))

## [6.5.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.5.2...v6.5.3) (2025-08-21)

### Bug Fixes

* add styles to fix toast positioning ([#881](https://github.com/onecx/onecx-portal-ui-libs/issues/881)) ([858cf69](https://github.com/onecx/onecx-portal-ui-libs/commit/858cf69321e029ace3f5f94ae1c76d69c1d0970d))
* set height of header left area and footer ([#882](https://github.com/onecx/onecx-portal-ui-libs/issues/882)) ([3e292e6](https://github.com/onecx/onecx-portal-ui-libs/commit/3e292e6e1e2fc2268c1cfe21b96730cc29211490))

## [6.5.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.5.1...v6.5.2) (2025-08-14)

### Bug Fixes

* adjust shell footer layout ([#879](https://github.com/onecx/onecx-portal-ui-libs/issues/879)) ([0f28acc](https://github.com/onecx/onecx-portal-ui-libs/commit/0f28acc1bb4bf9bea30f3882303f0c4ace330d89))

## [6.5.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.5.0...v6.5.1) (2025-08-14)

### Bug Fixes

* improve a11y in search header ([#873](https://github.com/onecx/onecx-portal-ui-libs/issues/873)) ([3a62a21](https://github.com/onecx/onecx-portal-ui-libs/commit/3a62a2186aff89a23ea1fda40506e0ad55b605fc))
* translation fail should not block other applications cherry pick ([#878](https://github.com/onecx/onecx-portal-ui-libs/issues/878)) ([5d00f12](https://github.com/onecx/onecx-portal-ui-libs/commit/5d00f12ef584be3e397a9b0a69d387d24f619272))

## [6.5.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.4.0...v6.5.0) (2025-08-09)

### Features

* add docs for angular cli styles building ([#849](https://github.com/onecx/onecx-portal-ui-libs/issues/849)) ([becffd3](https://github.com/onecx/onecx-portal-ui-libs/commit/becffd38bdc3179fea9de9cf849da510255f406b))

### Bug Fixes

* add header left min width ([#871](https://github.com/onecx/onecx-portal-ui-libs/issues/871)) ([51a4956](https://github.com/onecx/onecx-portal-ui-libs/commit/51a49561c041753844d7594c8fbfaeb0ba5f7515))

## [6.4.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.3.0...v6.4.0) (2025-08-07)

### Features

* add how to get debug logs of topics in browser console ([#865](https://github.com/onecx/onecx-portal-ui-libs/issues/865)) ([ad5c5b5](https://github.com/onecx/onecx-portal-ui-libs/commit/ad5c5b5b12d881547387d79fb09e9ea34e942171))
* add slot shell header left ([#855](https://github.com/onecx/onecx-portal-ui-libs/issues/855)) ([ad30751](https://github.com/onecx/onecx-portal-ui-libs/commit/ad3075173b62959d8cc2c7457bb7b2a0c94622f9))

## [6.3.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.2.1...v6.3.0) (2025-08-06)

### Features

* Make ManualBreadcrumbsTopic non-syncable ([#864](https://github.com/onecx/onecx-portal-ui-libs/issues/864)) ([7ca1a6f](https://github.com/onecx/onecx-portal-ui-libs/commit/7ca1a6fe09f4fa700b1aa5a4a792c2217fff8e51))
* migrations for portal-integration-angular removal ([#859](https://github.com/onecx/onecx-portal-ui-libs/issues/859)) ([8bc16db](https://github.com/onecx/onecx-portal-ui-libs/commit/8bc16db663a8126a29ce1cf2f36f6150c5184fb6))

### Bug Fixes

*  adjust translation path provider for tests ([#862](https://github.com/onecx/onecx-portal-ui-libs/issues/862)) ([7711760](https://github.com/onecx/onecx-portal-ui-libs/commit/7711760b312cec728931ebbaa0ef8ceb72fbc143))

## [6.2.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.2.0...v6.2.1) (2025-08-05)

### Bug Fixes

* adjust deprecation messages ([#856](https://github.com/onecx/onecx-portal-ui-libs/issues/856)) ([f596711](https://github.com/onecx/onecx-portal-ui-libs/commit/f5967114269152c405dbe104c1886eb1a41f8aa0))
* change the shell-core style variable values to the theme variable values ([#860](https://github.com/onecx/onecx-portal-ui-libs/issues/860)) ([60c302d](https://github.com/onecx/onecx-portal-ui-libs/commit/60c302d05178961437bb80ba42038674e056818d))

## [6.2.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.1.0...v6.2.0) (2025-07-29)

### Features

* adapt translation loading ([#846](https://github.com/onecx/onecx-portal-ui-libs/issues/846)) ([412dfe3](https://github.com/onecx/onecx-portal-ui-libs/commit/412dfe3d00397276fba1cdd198cc61b18ae85f6c))

### Bug Fixes

* remove shadow of vertical menu ([#852](https://github.com/onecx/onecx-portal-ui-libs/issues/852)) ([1ef72d2](https://github.com/onecx/onecx-portal-ui-libs/commit/1ef72d2e49ce3bb2290bb3cb8c5941bb0a4cc1a9))
* user footer tag for shell footer (a11y) ([#851](https://github.com/onecx/onecx-portal-ui-libs/issues/851)) ([a339e77](https://github.com/onecx/onecx-portal-ui-libs/commit/a339e778fb0bd45b180a54b4cac0ac2a71212a19))

## [6.1.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v6.0.0...v6.1.0) (2025-07-25)

### Features

* use shell-footer instead page-footer ([#848](https://github.com/onecx/onecx-portal-ui-libs/issues/848)) ([52eff52](https://github.com/onecx/onecx-portal-ui-libs/commit/52eff520ce625d924bcd0ae3580f87474dfd03c7))

## [6.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.999.0...v6.0.0) (2025-07-18)

### ⚠ BREAKING CHANGES

* merge libs v6 to main (#778)

### Features

* merge libs v6 to main ([#778](https://github.com/onecx/onecx-portal-ui-libs/issues/778)) ([396bca4](https://github.com/onecx/onecx-portal-ui-libs/commit/396bca4371192ea65c478121ce287efe03e0a2b1)), closes [#649](https://github.com/onecx/onecx-portal-ui-libs/issues/649) [#651](https://github.com/onecx/onecx-portal-ui-libs/issues/651) [#652](https://github.com/onecx/onecx-portal-ui-libs/issues/652) [#639](https://github.com/onecx/onecx-portal-ui-libs/issues/639) [#642](https://github.com/onecx/onecx-portal-ui-libs/issues/642)

### Chores

* **deps-dev:** bump @swc/cli from 0.7.7 to 0.7.8 ([#835](https://github.com/onecx/onecx-portal-ui-libs/issues/835)) ([63018d2](https://github.com/onecx/onecx-portal-ui-libs/commit/63018d28a6e02659ce238fba42eeb6033a05c783))
* **deps-dev:** bump @swc/core from 1.7.42 to 1.12.14 ([#837](https://github.com/onecx/onecx-portal-ui-libs/issues/837)) ([6ef5e18](https://github.com/onecx/onecx-portal-ui-libs/commit/6ef5e18433e9a9743aa15fa17fb5f954aa157bd3))
* **deps-dev:** bump @types/node from 22.7.9 to 24.0.14 ([#834](https://github.com/onecx/onecx-portal-ui-libs/issues/834)) ([0be9b8b](https://github.com/onecx/onecx-portal-ui-libs/commit/0be9b8b692688b0aaec49ceab52f119e590ff31e))

## [5.43.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.42.0...v5.43.0) (2025-06-16)

### Features

* add option to disable portal layout styles ([#771](https://github.com/onecx/onecx-portal-ui-libs/issues/771)) ([6bf11b4](https://github.com/onecx/onecx-portal-ui-libs/commit/6bf11b416111ec0850316f8aa6ef703fc837f635))
* added issuer in user profile ([#772](https://github.com/onecx/onecx-portal-ui-libs/issues/772)) ([d243b25](https://github.com/onecx/onecx-portal-ui-libs/commit/d243b253cd808d38e7a46b744c7c6ef759d38bd9))

### Bug Fixes

* filter filter-values null, undefined, empty ([#756](https://github.com/onecx/onecx-portal-ui-libs/issues/756)) ([8cb435e](https://github.com/onecx/onecx-portal-ui-libs/commit/8cb435e7ad1622fdccf57ae608c9423780e704b2))

## [5.42.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.41.2...v5.42.0) (2025-06-10)

### Features

* add toast handling to standalone shell ([#766](https://github.com/onecx/onecx-portal-ui-libs/issues/766)) ([eaa81a4](https://github.com/onecx/onecx-portal-ui-libs/commit/eaa81a40782a68fccff66db85758fcd3e5aaa07b))

## [5.41.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.41.1...v5.41.2) (2025-06-10)

### Bug Fixes

* translation path providing for angular utils ([#765](https://github.com/onecx/onecx-portal-ui-libs/issues/765)) ([ce16ecc](https://github.com/onecx/onecx-portal-ui-libs/commit/ce16eccda1b949e31d29a3f23f54be92a477d778))

## [5.41.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.41.0...v5.41.1) (2025-06-05)

### Bug Fixes

* fix permission service + translation handling ([#763](https://github.com/onecx/onecx-portal-ui-libs/issues/763)) ([5d7d343](https://github.com/onecx/onecx-portal-ui-libs/commit/5d7d3435c6b26177443107ca1abb8cac3371bfe7))

## [5.41.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.40.1...v5.41.0) (2025-06-03)

### Features

* permission service ([#759](https://github.com/onecx/onecx-portal-ui-libs/issues/759)) ([65c0e1e](https://github.com/onecx/onecx-portal-ui-libs/commit/65c0e1e310cd326f99d071d383b64883162b1c91))

### Refactoring

* copy portal-page to angular-utils ([#760](https://github.com/onecx/onecx-portal-ui-libs/issues/760)) ([69caeab](https://github.com/onecx/onecx-portal-ui-libs/commit/69caeab640d2d5ab7902e11f792e94088887c2e7))

## [5.40.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.40.0...v5.40.1) (2025-05-28)

### Bug Fixes

* export disabled auth service ([#755](https://github.com/onecx/onecx-portal-ui-libs/issues/755)) ([1b27d8c](https://github.com/onecx/onecx-portal-ui-libs/commit/1b27d8cebe843929a2e599c265822271e18615db))

## [5.40.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.39.0...v5.40.0) (2025-05-28)

### Features

* move PoratlApiConfiguration to angular-integration-interface ([#753](https://github.com/onecx/onecx-portal-ui-libs/issues/753)) ([e3d1d3d](https://github.com/onecx/onecx-portal-ui-libs/commit/e3d1d3d47de73d00f78a2466ddd7dd3afec9ed25))

## [5.39.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.38.0...v5.39.0) (2025-05-27)

### Features

* cherry-pick disabled auth service ([#739](https://github.com/onecx/onecx-portal-ui-libs/issues/739)) ([22b2da8](https://github.com/onecx/onecx-portal-ui-libs/commit/22b2da8188eca2a2dd9e7ec2336b8c6f7c49031a))
* create new library integration-tests ([#750](https://github.com/onecx/onecx-portal-ui-libs/issues/750)) ([c7eecb2](https://github.com/onecx/onecx-portal-ui-libs/commit/c7eecb2893e3d5d8b1af218dc8e0a825eea008b8))
* prepared typescript script in integration-tests ([#751](https://github.com/onecx/onecx-portal-ui-libs/issues/751)) ([57ebf28](https://github.com/onecx/onecx-portal-ui-libs/commit/57ebf2859fe6f7e4cbabf23b584bb4e9706e50da))

### Bug Fixes

* fix storybook rendering ([#742](https://github.com/onecx/onecx-portal-ui-libs/issues/742)) ([60df27a](https://github.com/onecx/onecx-portal-ui-libs/commit/60df27a10b9056dff551f441a3cd5e2f3a1a2fbb))
* toast message word breaks ([#740](https://github.com/onecx/onecx-portal-ui-libs/issues/740)) ([e238be7](https://github.com/onecx/onecx-portal-ui-libs/commit/e238be7f975f25124ef3f5485c2b00757e3c8e6b))

## [5.38.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.37.0...v5.38.0) (2025-05-08)

### Features

* add release-with-migrations executor ([#716](https://github.com/onecx/onecx-portal-ui-libs/issues/716)) ([482aad9](https://github.com/onecx/onecx-portal-ui-libs/commit/482aad9d41f94c7664325b9315d75058ede9b49d))

### Bug Fixes

* dynamic css variables ([#733](https://github.com/onecx/onecx-portal-ui-libs/issues/733)) ([#734](https://github.com/onecx/onecx-portal-ui-libs/issues/734)) ([27bda33](https://github.com/onecx/onecx-portal-ui-libs/commit/27bda33d7b50b210b7c1540834ad78b83a6c28c5))

## [5.37.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.36.0...v5.37.0) (2025-05-07)

### Features

* style isolation cherry-pick ([#729](https://github.com/onecx/onecx-portal-ui-libs/issues/729)) ([b759790](https://github.com/onecx/onecx-portal-ui-libs/commit/b759790af5865dd83e4671d9871efc6283556b3c)), closes [#713](https://github.com/onecx/onecx-portal-ui-libs/issues/713)

## [5.36.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.35.1...v5.36.0) (2025-05-07)

### Features

* add parameters service ([#724](https://github.com/onecx/onecx-portal-ui-libs/issues/724)) ([82539e0](https://github.com/onecx/onecx-portal-ui-libs/commit/82539e0099848219b7003aa375a53bfbf871884e))

## [5.35.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.35.0...v5.35.1) (2025-04-28)

### Bug Fixes

* multiple dialogs ([#718](https://github.com/onecx/onecx-portal-ui-libs/issues/718)) ([07c6d2c](https://github.com/onecx/onecx-portal-ui-libs/commit/07c6d2cbc110a6da9b91e9e8fa2f745b98173c54))
* remove negative margin on active menu items in horizontal menu ([#715](https://github.com/onecx/onecx-portal-ui-libs/issues/715)) ([a54ffb8](https://github.com/onecx/onecx-portal-ui-libs/commit/a54ffb8c469c046963289afd862e1708b0d7e700))

## [5.35.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.5...v5.35.0) (2025-04-24)

### Features

* create and use CurrentLocationTopic, add CapabilityService and topic debugger ([#689](https://github.com/onecx/onecx-portal-ui-libs/issues/689)) ([b85bff7](https://github.com/onecx/onecx-portal-ui-libs/commit/b85bff7ae46d923efac7d466c91fe3f3cd92a690))
* standalone improvements from develop ([#712](https://github.com/onecx/onecx-portal-ui-libs/issues/712)) ([56023a6](https://github.com/onecx/onecx-portal-ui-libs/commit/56023a635673100dde47bc848709639543affef5))

## [5.34.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.4...v5.34.5) (2025-04-10)

### Bug Fixes

* configuratio service topic type ([#710](https://github.com/onecx/onecx-portal-ui-libs/issues/710)) ([12cd1cd](https://github.com/onecx/onecx-portal-ui-libs/commit/12cd1cdea1de95b9426c8e00efe216cfffb9b64d))

## [5.34.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.3...v5.34.4) (2025-04-10)

### Bug Fixes

* configuration service init ([#709](https://github.com/onecx/onecx-portal-ui-libs/issues/709)) ([d5c6199](https://github.com/onecx/onecx-portal-ui-libs/commit/d5c619904170a0fe7068c0f00247770ab47de8ec))

## [5.34.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.2...v5.34.3) (2025-04-10)

### Bug Fixes

* isInitialized resolve after init called ([#706](https://github.com/onecx/onecx-portal-ui-libs/issues/706)) ([812cd96](https://github.com/onecx/onecx-portal-ui-libs/commit/812cd964a7f4c0c329b91905cac3dcd96c7340d7))

## [5.34.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.1...v5.34.2) (2025-04-09)

### Bug Fixes

* ensure origin mock exists in angular-accelerator testing and data list grid tests ([#703](https://github.com/onecx/onecx-portal-ui-libs/issues/703)) ([ba533b4](https://github.com/onecx/onecx-portal-ui-libs/commit/ba533b4aac79d7e951b449abf49f31483d52495a))
* use menu item colors for topbar action panel list items ([#701](https://github.com/onecx/onecx-portal-ui-libs/issues/701)) ([58df30c](https://github.com/onecx/onecx-portal-ui-libs/commit/58df30ce3cdb35155437a47850026335e3eb81a3))

## [5.34.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.34.0...v5.34.1) (2025-04-07)

### Bug Fixes

* displaying topbar action buttons responsive ([#698](https://github.com/onecx/onecx-portal-ui-libs/issues/698)) ([74705a6](https://github.com/onecx/onecx-portal-ui-libs/commit/74705a62afef71b5517ca597913871ea5d09b0c7))

## [5.34.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.33.0...v5.34.0) (2025-04-04)

### Features

* added iconPos for Actions ([#687](https://github.com/onecx/onecx-portal-ui-libs/issues/687)) ([c2c8732](https://github.com/onecx/onecx-portal-ui-libs/commit/c2c87321417f4e10d19913a457a208647fb4cd22))
* mock creation for services ([#672](https://github.com/onecx/onecx-portal-ui-libs/issues/672)) ([6697032](https://github.com/onecx/onecx-portal-ui-libs/commit/6697032e6a353346cc754f11683bff64fd46d99c))
* replace shell footer with workspace footer, improve header left logo loading and layout ([#697](https://github.com/onecx/onecx-portal-ui-libs/issues/697)) ([a5d8293](https://github.com/onecx/onecx-portal-ui-libs/commit/a5d8293afa6f2c945929354a710f5df5e2642f70))

### Bug Fixes

* assert theme presence instead of workspace to display content ([#685](https://github.com/onecx/onecx-portal-ui-libs/issues/685)) ([#686](https://github.com/onecx/onecx-portal-ui-libs/issues/686)) ([fa9180d](https://github.com/onecx/onecx-portal-ui-libs/commit/fa9180d8bf08fd4d69e2d02c13e965957bdf2e74))
* menu sidebar, improve menu handling and re-rendering ([#693](https://github.com/onecx/onecx-portal-ui-libs/issues/693)) ([43fb503](https://github.com/onecx/onecx-portal-ui-libs/commit/43fb503252d7204b8fc710d19aea85c02a65169f))
* remove dialog when route changes ([#688](https://github.com/onecx/onecx-portal-ui-libs/issues/688)) ([64e3953](https://github.com/onecx/onecx-portal-ui-libs/commit/64e3953c4ec999f82e0debe2b0ece09b1b7bba90))

## [5.33.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.32.1...v5.33.0) (2025-03-13)

### Features

* theming adjustments for angular 18 ([#677](https://github.com/onecx/onecx-portal-ui-libs/issues/677)) ([88ed0d7](https://github.com/onecx/onecx-portal-ui-libs/commit/88ed0d72ca65cc482dcbda1ab4c826e5a33d310e))

### Bug Fixes

* remove redundant dependency on ngx-translate TranslateService in… ([#673](https://github.com/onecx/onecx-portal-ui-libs/issues/673)) ([080cb47](https://github.com/onecx/onecx-portal-ui-libs/commit/080cb4700986ebede2fdae2901b2cf406c9285f3))

## [5.32.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.32.0...v5.32.1) (2025-02-28)

### Bug Fixes

* cleanup basic layout: header, footer, menu ([#676](https://github.com/onecx/onecx-portal-ui-libs/issues/676)) ([1f60e53](https://github.com/onecx/onecx-portal-ui-libs/commit/1f60e53194aa19dbb85f4450c5fa620dd36001bd))
* date column filtering ([#666](https://github.com/onecx/onecx-portal-ui-libs/issues/666)) ([7cb2388](https://github.com/onecx/onecx-portal-ui-libs/commit/7cb238864e81c3b783e55b9c421d11ad910a669b))
* logo loaded twice ([#668](https://github.com/onecx/onecx-portal-ui-libs/issues/668)) ([1f51904](https://github.com/onecx/onecx-portal-ui-libs/commit/1f5190428f6fc603e5064b7b7b8f8385116d5255))

## [5.32.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.31.0...v5.32.0) (2025-01-31)

### Features

* added permissions store connector service ([#661](https://github.com/onecx/onecx-portal-ui-libs/issues/661)) ([7e9f6dd](https://github.com/onecx/onecx-portal-ui-libs/commit/7e9f6dd6f000d3379d1c8848bb96d250845d7445))
* portal dialog service templating ([#618](https://github.com/onecx/onecx-portal-ui-libs/issues/618)) ([d51ef88](https://github.com/onecx/onecx-portal-ui-libs/commit/d51ef885f2e3d6bbb3881546b495f867135f3a2f))

### Bug Fixes

* portal dialog service docs fix ([#636](https://github.com/onecx/onecx-portal-ui-libs/issues/636)) ([c92cd51](https://github.com/onecx/onecx-portal-ui-libs/commit/c92cd51ca6d4311ed183ebdb047f757e4d449722))

### Refactoring

* ensure unique ocx content title id ([#646](https://github.com/onecx/onecx-portal-ui-libs/issues/646)) ([9180db9](https://github.com/onecx/onecx-portal-ui-libs/commit/9180db91ec644fbcc2e2d55466723fd1d762ae46))

## [5.31.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.30.0...v5.31.0) (2025-01-15)

### Features

* implement id filter for div harness ([#643](https://github.com/onecx/onecx-portal-ui-libs/issues/643)) ([5bb39f3](https://github.com/onecx/onecx-portal-ui-libs/commit/5bb39f34de76f99b2ebe6085ac2a644d1676e849))
* nx release with tag ([#644](https://github.com/onecx/onecx-portal-ui-libs/issues/644)) ([b16d8ce](https://github.com/onecx/onecx-portal-ui-libs/commit/b16d8ce565861ab66622fe44f69014f820941b0a))
* standalone mode ([#614](https://github.com/onecx/onecx-portal-ui-libs/issues/614)) ([fc8a3d3](https://github.com/onecx/onecx-portal-ui-libs/commit/fc8a3d3043394730b351ca88b30d0f786b347816))

### Bug Fixes

* fixed channel for release candidate ([#648](https://github.com/onecx/onecx-portal-ui-libs/issues/648)) ([f18d80e](https://github.com/onecx/onecx-portal-ui-libs/commit/f18d80e9183fa0c42f05d88648919a7799eee3f5))
* remove unwanted strings ([#645](https://github.com/onecx/onecx-portal-ui-libs/issues/645)) ([76fde91](https://github.com/onecx/onecx-portal-ui-libs/commit/76fde9145432dac819d6774a41aee3d394a62c8b))

## [5.30.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.29.0...v5.30.0) (2025-01-07)

### Features

* allow to specify autofocus for buttons ([#634](https://github.com/onecx/onecx-portal-ui-libs/issues/634)) ([39230d6](https://github.com/onecx/onecx-portal-ui-libs/commit/39230d616b8a8b255a3594f3b46d0b391472cf0e))
* column-group-selection dropdown div has an id ([#629](https://github.com/onecx/onecx-portal-ui-libs/issues/629)) ([8656a47](https://github.com/onecx/onecx-portal-ui-libs/commit/8656a47800ecfb9a864051c58034e1a7a76381f8))
* diagram components colors ([#630](https://github.com/onecx/onecx-portal-ui-libs/issues/630)) ([3d69020](https://github.com/onecx/onecx-portal-ui-libs/commit/3d69020398c46baae923b2def2d815f6ddf4dff0))
* disabled header action buttons can have tooltip ([#633](https://github.com/onecx/onecx-portal-ui-libs/issues/633)) ([740ac32](https://github.com/onecx/onecx-portal-ui-libs/commit/740ac327f77b0abe690e5414d017a38c5e5e5329))

## [5.29.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.28.0...v5.29.0) (2024-12-02)

### Features

* add CI and storybook to develop ([#622](https://github.com/onecx/onecx-portal-ui-libs/issues/622)) ([3f3da60](https://github.com/onecx/onecx-portal-ui-libs/commit/3f3da6001ed409b909ec80478ec8fa392ada67cf))
* implemented build-copy command ([#617](https://github.com/onecx/onecx-portal-ui-libs/issues/617)) ([a3dfecc](https://github.com/onecx/onecx-portal-ui-libs/commit/a3dfecc2bb28619fa30418a9084cc76935da83b9))
* README update ([#620](https://github.com/onecx/onecx-portal-ui-libs/issues/620)) ([bb1ac87](https://github.com/onecx/onecx-portal-ui-libs/commit/bb1ac871af95691567326633afec70bb4fd8b4b2))

### Bug Fixes

* overflow actions should use provided id ([#627](https://github.com/onecx/onecx-portal-ui-libs/issues/627)) ([aa6b9f8](https://github.com/onecx/onecx-portal-ui-libs/commit/aa6b9f86387ae032bbdd83e7852f0cca936e5503))
* tooltip added for select all in data table ([#626](https://github.com/onecx/onecx-portal-ui-libs/issues/626)) ([d46f65f](https://github.com/onecx/onecx-portal-ui-libs/commit/d46f65f4d192383aa3cf56a716bff0885b91d9bf))

### Chores

* prerelease branch develop added ([#619](https://github.com/onecx/onecx-portal-ui-libs/issues/619)) ([6dd0b41](https://github.com/onecx/onecx-portal-ui-libs/commit/6dd0b41708ea36fa934ced9bf3ee3a67068a9c19))

## [5.28.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.27.1...v5.28.0) (2024-11-22)

### Features

* action buttons have ids ([#616](https://github.com/onecx/onecx-portal-ui-libs/issues/616)) ([0bdebe6](https://github.com/onecx/onecx-portal-ui-libs/commit/0bdebe641363fa5657d7dd0d730f1dcc9d7768cc))

## [5.27.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.27.0...v5.27.1) (2024-11-19)

### Bug Fixes

* loading of favicon and logo url ([#612](https://github.com/onecx/onecx-portal-ui-libs/issues/612)) ([477ab49](https://github.com/onecx/onecx-portal-ui-libs/commit/477ab498d95191bdf06d479588f08e84257bf3bf))

## [5.27.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.26.0...v5.27.0) (2024-11-19)

### Features

* show all option controlled in all data views ([#613](https://github.com/onecx/onecx-portal-ui-libs/issues/613)) ([ff00417](https://github.com/onecx/onecx-portal-ui-libs/commit/ff0041762f75a94ed81e05584350e2587d5e81f8))

### Chores

* **deps-dev:** bump ng-mocks from 14.13.0 to 14.13.1 ([#610](https://github.com/onecx/onecx-portal-ui-libs/issues/610)) ([5122c72](https://github.com/onecx/onecx-portal-ui-libs/commit/5122c7259684f3e367cec6a6e575f8bb59537f16))

## [5.26.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.25.0...v5.26.0) (2024-11-15)

### Features

* storybooks stories split into subfolders ([#581](https://github.com/onecx/onecx-portal-ui-libs/issues/581)) ([b8e476e](https://github.com/onecx/onecx-portal-ui-libs/commit/b8e476e6880216d90198e33ea60fc7fca12ecf4d))

### Bug Fixes

* on image load rate the 204 as error to display placeholder ([#606](https://github.com/onecx/onecx-portal-ui-libs/issues/606)) ([3129dd5](https://github.com/onecx/onecx-portal-ui-libs/commit/3129dd52d5eca454646df5b5ee9b997e0916137e))
* onecx versions in libs peerDependencies are now updated correctly ([#607](https://github.com/onecx/onecx-portal-ui-libs/issues/607)) ([b7f2066](https://github.com/onecx/onecx-portal-ui-libs/commit/b7f20667d2234a5dbc4877c7d486a135d662cc18))

### Chores

* **deps:** bump the angular group with 16 updates ([#608](https://github.com/onecx/onecx-portal-ui-libs/issues/608)) ([4ef13b3](https://github.com/onecx/onecx-portal-ui-libs/commit/4ef13b3aa2395ec1f4e2efa3e502484bfaa7fc0e))
* **deps:** bump the angular group with 20 updates ([#601](https://github.com/onecx/onecx-portal-ui-libs/issues/601)) ([fb3c747](https://github.com/onecx/onecx-portal-ui-libs/commit/fb3c747b021c61348aefc06261a714ee258def69))

## [5.25.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.24.0...v5.25.0) (2024-11-13)

### Features

* correct wording in criteria util ([#525](https://github.com/onecx/onecx-portal-ui-libs/issues/525)) ([f02dac2](https://github.com/onecx/onecx-portal-ui-libs/commit/f02dac2d15e846e9060cdee1575b241afce7d1dc))

### Bug Fixes

* checkbox checked when all selectable items selected ([#598](https://github.com/onecx/onecx-portal-ui-libs/issues/598)) ([cef84ce](https://github.com/onecx/onecx-portal-ui-libs/commit/cef84ce6b5a37cab8c37de2c6afffdfa05c67b22))
* custom group selector reordering applied to table displayed columns ([#597](https://github.com/onecx/onecx-portal-ui-libs/issues/597)) ([308abe8](https://github.com/onecx/onecx-portal-ui-libs/commit/308abe83424747834fa76ef7bbe6990c936bfc72))
* data table column filter templating ([#599](https://github.com/onecx/onecx-portal-ui-libs/issues/599)) ([132c7d5](https://github.com/onecx/onecx-portal-ui-libs/commit/132c7d58115a0a3d00f945deedaebba36c2041ad))
* filter options computed correctly ([#596](https://github.com/onecx/onecx-portal-ui-libs/issues/596)) ([ec220dc](https://github.com/onecx/onecx-portal-ui-libs/commit/ec220dc15cba4f1a0bc207daac8bf88ff90b54a9))
* lazy render list and table templates ([#585](https://github.com/onecx/onecx-portal-ui-libs/issues/585)) ([cc0faea](https://github.com/onecx/onecx-portal-ui-libs/commit/cc0faeaa3f75d0b442e6bf5ac81e5faedf115cd9))

## [5.24.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.6...v5.24.0) (2024-11-13)

### Features

* search button order config ([#594](https://github.com/onecx/onecx-portal-ui-libs/issues/594)) ([7aa5231](https://github.com/onecx/onecx-portal-ui-libs/commit/7aa523167e3d95864594d46187797be06e404563))

### Bug Fixes

* list title no longer clickable ([#593](https://github.com/onecx/onecx-portal-ui-libs/issues/593)) ([07a9f63](https://github.com/onecx/onecx-portal-ui-libs/commit/07a9f63b83381e01ef2458f04c0da6b38a066d9f))
* possibility to check for multiple permissions ([#590](https://github.com/onecx/onecx-portal-ui-libs/issues/590)) ([2abc2fd](https://github.com/onecx/onecx-portal-ui-libs/commit/2abc2fde369831943188a203aedd09ed5612b845))
* table header layout improved ([#595](https://github.com/onecx/onecx-portal-ui-libs/issues/595)) ([596aa1f](https://github.com/onecx/onecx-portal-ui-libs/commit/596aa1f0801eeefaa5214620e75610814c28a607))

## [5.23.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.5...v5.23.6) (2024-11-12)

### Bug Fixes

* dates using default comparator for sorting ([#591](https://github.com/onecx/onecx-portal-ui-libs/issues/591)) ([2940931](https://github.com/onecx/onecx-portal-ui-libs/commit/2940931ba811da6bc2b0b5960436c3d6ffc9c143))
* filter view state change initialized  ([#592](https://github.com/onecx/onecx-portal-ui-libs/issues/592)) ([d6df36a](https://github.com/onecx/onecx-portal-ui-libs/commit/d6df36acbfa8408e72ccf48798b83918d3f0d2c0))
* if permission should use else block for undefined permissions ([#589](https://github.com/onecx/onecx-portal-ui-libs/issues/589)) ([137a2a1](https://github.com/onecx/onecx-portal-ui-libs/commit/137a2a10198b6890af8eb90f45a002d4a13138ec))

## [5.23.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.4...v5.23.5) (2024-11-12)

### Bug Fixes

* use date format in filter view ([#588](https://github.com/onecx/onecx-portal-ui-libs/issues/588)) ([c9d070e](https://github.com/onecx/onecx-portal-ui-libs/commit/c9d070e72d1cb959629330003cea885c37240bd7))

## [5.23.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.3...v5.23.4) (2024-11-12)

### Bug Fixes

* Replace single comment with multi line comment in all scss files ([#587](https://github.com/onecx/onecx-portal-ui-libs/issues/587)) ([82719b7](https://github.com/onecx/onecx-portal-ui-libs/commit/82719b7eadb748c474dd0bb5bae24b5528524199))

## [5.23.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.2...v5.23.3) (2024-11-11)

### Bug Fixes

* clean up commented out code, remove google font from output.css ([#584](https://github.com/onecx/onecx-portal-ui-libs/issues/584)) ([c34e05a](https://github.com/onecx/onecx-portal-ui-libs/commit/c34e05a37d0bdc1ac92a535d4b428262f17b025c))

## [5.23.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.1...v5.23.2) (2024-11-08)

### Bug Fixes

* remove downloading of external fonts ([#583](https://github.com/onecx/onecx-portal-ui-libs/issues/583)) ([58ad93f](https://github.com/onecx/onecx-portal-ui-libs/commit/58ad93f4e0ce2a76610b0039a865d75583fc2fbf))

## [5.23.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.23.0...v5.23.1) (2024-11-07)

### Bug Fixes

* filter-view export ([#582](https://github.com/onecx/onecx-portal-ui-libs/issues/582)) ([2e85993](https://github.com/onecx/onecx-portal-ui-libs/commit/2e859933426e78a72fc059a75052f27b0fbbe7f3))

## [5.23.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.22.2...v5.23.0) (2024-11-06)

### Features

* filter view component with chips and overlay ([#579](https://github.com/onecx/onecx-portal-ui-libs/issues/579)) ([659c51a](https://github.com/onecx/onecx-portal-ui-libs/commit/659c51a205a406e5f1ee203cac4813bea5d308dd))

## [5.22.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.22.1...v5.22.2) (2024-11-04)

### Bug Fixes

* introduce AuthProxyService to reduce token calls ([#577](https://github.com/onecx/onecx-portal-ui-libs/issues/577)) ([b8bfcd9](https://github.com/onecx/onecx-portal-ui-libs/commit/b8bfcd9cc99d5b115a487426cc51507adccb2ad3))

## [5.22.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.22.0...v5.22.1) (2024-11-04)

### Bug Fixes

* use replaceUrl for first navigate in router connector ([#576](https://github.com/onecx/onecx-portal-ui-libs/issues/576)) ([affdd8c](https://github.com/onecx/onecx-portal-ui-libs/commit/affdd8c54b794bd45b45e0958c9c400d0a9fd5b5))

## [5.22.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.21.0...v5.22.0) (2024-10-29)

### Features

* new menu-inline-border-color variable ([#567](https://github.com/onecx/onecx-portal-ui-libs/issues/567)) ([d1ec231](https://github.com/onecx/onecx-portal-ui-libs/commit/d1ec23169bf4ae63f55715136627fa113ffc411a))

### Bug Fixes

* fixed styling that maximizes dialogs on mobiles ([#561](https://github.com/onecx/onecx-portal-ui-libs/issues/561)) ([48ba214](https://github.com/onecx/onecx-portal-ui-libs/commit/48ba214316bd4719a33adbaeacc9eb8e6f9eeff7))

## [5.21.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.20.1...v5.21.0) (2024-10-29)

### Features

* dialog buttons can receive custom id ([#566](https://github.com/onecx/onecx-portal-ui-libs/issues/566)) ([eb78d52](https://github.com/onecx/onecx-portal-ui-libs/commit/eb78d5230aa9ba270463ff548af510607830e3e5))

### Bug Fixes

* calendar month and date items focusable ([#558](https://github.com/onecx/onecx-portal-ui-libs/issues/558)) ([f624545](https://github.com/onecx/onecx-portal-ui-libs/commit/f62454507182ca84b3bb21d9c0b0ce9311be6040))
* custom group selection saved, displaying correct columns on page reload, remove clear column group selection ([#562](https://github.com/onecx/onecx-portal-ui-libs/issues/562)) ([0a8d9c1](https://github.com/onecx/onecx-portal-ui-libs/commit/0a8d9c1c3a61fa5a4aff0d7b085c8834ac824580))
* data-view-controls translations ([#563](https://github.com/onecx/onecx-portal-ui-libs/issues/563)) ([fc25ec2](https://github.com/onecx/onecx-portal-ui-libs/commit/fc25ec214da27c48820340751fda4c548305f397))
* dialog service right aligned buttons pushed to right ([#565](https://github.com/onecx/onecx-portal-ui-libs/issues/565)) ([9e61f05](https://github.com/onecx/onecx-portal-ui-libs/commit/9e61f055add7aadb737c4ae9ea06533e3e0022fb))
* panel icon focus visible ([#557](https://github.com/onecx/onecx-portal-ui-libs/issues/557)) ([6b0d34f](https://github.com/onecx/onecx-portal-ui-libs/commit/6b0d34f0125427783892481b60d7cf3d937c31ff))
* shell translations for MFEs and RCs ([#564](https://github.com/onecx/onecx-portal-ui-libs/issues/564)) ([f5f3ff6](https://github.com/onecx/onecx-portal-ui-libs/commit/f5f3ff64c2a876e4274dc7ed9b0757fe1c1f8684))

## [5.20.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.20.0...v5.20.1) (2024-10-24)

### Bug Fixes

* replace in navigate ([#559](https://github.com/onecx/onecx-portal-ui-libs/issues/559)) ([bb648d1](https://github.com/onecx/onecx-portal-ui-libs/commit/bb648d1b2f60a881d5a1b6ccc4a553d0f2a706b8))

## [5.20.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.19.4...v5.20.0) (2024-10-23)

### Features

* NavigatedEvent type created ([#555](https://github.com/onecx/onecx-portal-ui-libs/issues/555)) ([9c9157b](https://github.com/onecx/onecx-portal-ui-libs/commit/9c9157b6a59d08fb3e65ca18a07832646eb2b6d5))

### Bug Fixes

* focus order and alignment of buttons in dialog ([#554](https://github.com/onecx/onecx-portal-ui-libs/issues/554)) ([8b866cc](https://github.com/onecx/onecx-portal-ui-libs/commit/8b866cca57c5cb729cabb452727424151b3b9a31))
* icons hidden in topbar menu ([#540](https://github.com/onecx/onecx-portal-ui-libs/issues/540)) ([afc34c9](https://github.com/onecx/onecx-portal-ui-libs/commit/afc34c9eb905731c816e8fb2f490c93c72fb2b36))
* remove history ([#556](https://github.com/onecx/onecx-portal-ui-libs/issues/556)) ([fc123a3](https://github.com/onecx/onecx-portal-ui-libs/commit/fc123a3f7395fa23006b93f8fe62921fb9349c49))
* simple advanced button correction ([#553](https://github.com/onecx/onecx-portal-ui-libs/issues/553)) ([19f4610](https://github.com/onecx/onecx-portal-ui-libs/commit/19f461093ff3af2b6ba8f931a5fb48352765b227))

## [5.19.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.19.3...v5.19.4) (2024-10-18)

### Bug Fixes

* cast filter value to string ([#549](https://github.com/onecx/onecx-portal-ui-libs/issues/549)) ([7f01113](https://github.com/onecx/onecx-portal-ui-libs/commit/7f01113c65a929f7960ba24dbdcd48492c988e46))

## [5.19.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.19.2...v5.19.3) (2024-10-18)

### Bug Fixes

* UI state custom group column selector ([#544](https://github.com/onecx/onecx-portal-ui-libs/issues/544)) ([e2cecf3](https://github.com/onecx/onecx-portal-ui-libs/commit/e2cecf3ebc070189fc3ffdb8b1f58305fac6973f))

## [5.19.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.19.1...v5.19.2) (2024-10-16)

### Bug Fixes

* revert menu header padding ([#545](https://github.com/onecx/onecx-portal-ui-libs/issues/545)) ([41c880c](https://github.com/onecx/onecx-portal-ui-libs/commit/41c880cd1217d1e1dbcf58c116425a59108ba827))

## [5.19.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.19.0...v5.19.1) (2024-10-16)

### Bug Fixes

* fix type of warning in portal-page-header ([#542](https://github.com/onecx/onecx-portal-ui-libs/issues/542)) ([4e652a1](https://github.com/onecx/onecx-portal-ui-libs/commit/4e652a11068ce5669cd1b7d514cd20122cd0f4ca))
* renaming payload navigated event to navigated event payload ([#543](https://github.com/onecx/onecx-portal-ui-libs/issues/543)) ([855a16e](https://github.com/onecx/onecx-portal-ui-libs/commit/855a16eba64e28c5e892249a42990428adebe60a))

## [5.19.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.18.1...v5.19.0) (2024-10-15)

### Features

* add navigation history ([#532](https://github.com/onecx/onecx-portal-ui-libs/issues/532)) ([ae4b583](https://github.com/onecx/onecx-portal-ui-libs/commit/ae4b5835717bdbe258e2977e195d0259dbbf9519))
* panelmenu component style adjustments ([#533](https://github.com/onecx/onecx-portal-ui-libs/issues/533)) ([3a3ed93](https://github.com/onecx/onecx-portal-ui-libs/commit/3a3ed9322096ec56161b13f3958a03787062b3c8))

## [5.18.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.18.0...v5.18.1) (2024-10-11)

### Bug Fixes

* search config slot name changes ([#539](https://github.com/onecx/onecx-portal-ui-libs/issues/539)) ([0faecd9](https://github.com/onecx/onecx-portal-ui-libs/commit/0faecd944bbd0323a844e3167161782c76d3529e))
* truthy filter check correction ([#538](https://github.com/onecx/onecx-portal-ui-libs/issues/538)) ([996de4e](https://github.com/onecx/onecx-portal-ui-libs/commit/996de4e100f20d5cc4830a29cf38f829b12ccb79))

## [5.18.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.17.2...v5.18.0) (2024-10-11)

### Features

* filter for empty value in data table ([#534](https://github.com/onecx/onecx-portal-ui-libs/issues/534)) ([932e9fb](https://github.com/onecx/onecx-portal-ui-libs/commit/932e9fba5a9ace1588ee6c655b8a174f2ea20c21))

## [5.17.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.17.1...v5.17.2) (2024-10-10)

### Bug Fixes

* app config service exported correctly ([#537](https://github.com/onecx/onecx-portal-ui-libs/issues/537)) ([b05e319](https://github.com/onecx/onecx-portal-ui-libs/commit/b05e31969ddcf7bb2cf5217c08ca193464a09cae))
* only display column group selection on table view ([#535](https://github.com/onecx/onecx-portal-ui-libs/issues/535)) ([0a40237](https://github.com/onecx/onecx-portal-ui-libs/commit/0a40237548235aa79547d338d3ccca1ba900c5c0))

## [5.17.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.17.0...v5.17.1) (2024-10-10)

### Bug Fixes

* revert app config service package change ([#536](https://github.com/onecx/onecx-portal-ui-libs/issues/536)) ([6d0bdb4](https://github.com/onecx/onecx-portal-ui-libs/commit/6d0bdb4cb4f1fa38d30f3b4c9ad79f71ea516c32))

## [5.17.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.16.1...v5.17.0) (2024-10-09)

### Features

* add util for using nested key definitions in ngrx-local-storage-sync ([#519](https://github.com/onecx/onecx-portal-ui-libs/issues/519)) ([81137cf](https://github.com/onecx/onecx-portal-ui-libs/commit/81137cf258bce2d8b3f9dbbe1e66eeb16bb1abf9))
* menu focus should be darker ([#531](https://github.com/onecx/onecx-portal-ui-libs/issues/531)) ([3993c50](https://github.com/onecx/onecx-portal-ui-libs/commit/3993c50746e7893981d165891bf42f0c71bccb02))
* shell base variables fixed ([#530](https://github.com/onecx/onecx-portal-ui-libs/issues/530)) ([3825629](https://github.com/onecx/onecx-portal-ui-libs/commit/382562995f74f728dbb02c833cfbc7bb3a309be4))

## [5.16.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.16.0...v5.16.1) (2024-10-08)

### Bug Fixes

* angular-remote-component referenced in package of angular-accelerator ([#529](https://github.com/onecx/onecx-portal-ui-libs/issues/529)) ([02eb3a4](https://github.com/onecx/onecx-portal-ui-libs/commit/02eb3a41c45cf937f2a706bd52c15603ff720189))

## [5.16.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.15.0...v5.16.0) (2024-10-07)

### Features

* search config slot in search header and column group slot in interactive-data-view ([#369](https://github.com/onecx/onecx-portal-ui-libs/issues/369)) ([bbf7073](https://github.com/onecx/onecx-portal-ui-libs/commit/bbf7073e87496d1efb8faeafa846294c1e559ea2))

## [5.15.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.14.0...v5.15.0) (2024-10-04)

### Features

* commit for release ([#522](https://github.com/onecx/onecx-portal-ui-libs/issues/522)) ([395c3b8](https://github.com/onecx/onecx-portal-ui-libs/commit/395c3b8ee7fb1adefe21493726d71b7579eb4a85))

## [5.14.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.13.0...v5.14.0) (2024-10-02)

### Features

* added method to correct utc date ([#517](https://github.com/onecx/onecx-portal-ui-libs/issues/517)) ([6c68982](https://github.com/onecx/onecx-portal-ui-libs/commit/6c689829671c832ac3537f88477e643f65feafba))
* button-dialog and data-view-controls accessibility ([#509](https://github.com/onecx/onecx-portal-ui-libs/issues/509)) ([2adece9](https://github.com/onecx/onecx-portal-ui-libs/commit/2adece90d2e24fea38c20031b2fcd3405c83847b))
* increased accessibility of data list grid component ([#496](https://github.com/onecx/onecx-portal-ui-libs/issues/496)) ([3804dd6](https://github.com/onecx/onecx-portal-ui-libs/commit/3804dd6613834f999f3e809dc09580ac1c4a8e90))
* interactive data view and its children accessibility ([#502](https://github.com/onecx/onecx-portal-ui-libs/issues/502)) ([f54c93f](https://github.com/onecx/onecx-portal-ui-libs/commit/f54c93f8c81401981e857348360e0e6a360d3a73))

### Chores

* **deps-dev:** bump @storybook/addon-a11y from 8.3.2 to 8.3.3 ([#512](https://github.com/onecx/onecx-portal-ui-libs/issues/512)) ([460807d](https://github.com/onecx/onecx-portal-ui-libs/commit/460807dad65b8d82d746882049049513a1520410))

## [5.13.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.12.2...v5.13.0) (2024-09-27)

### Features

* add page not found component ([#495](https://github.com/onecx/onecx-portal-ui-libs/issues/495)) ([c94da15](https://github.com/onecx/onecx-portal-ui-libs/commit/c94da156f4f510070a59862ac7631804d6602ddd))
* data table accessibility ([#497](https://github.com/onecx/onecx-portal-ui-libs/issues/497)) ([1d286a9](https://github.com/onecx/onecx-portal-ui-libs/commit/1d286a987d62d21ce732a41607ad6e8c83f3d98a))
* diagram component accessibility improvements ([#484](https://github.com/onecx/onecx-portal-ui-libs/issues/484)) ([76c6540](https://github.com/onecx/onecx-portal-ui-libs/commit/76c6540322570c7d6292cb2216eba8a24e780b63))
* page header accessibility improvements ([#489](https://github.com/onecx/onecx-portal-ui-libs/issues/489)) ([07d5a5b](https://github.com/onecx/onecx-portal-ui-libs/commit/07d5a5b30d84e1fc05069a3091ce55c48d556e44))
* search header accessibility improvements ([#482](https://github.com/onecx/onecx-portal-ui-libs/issues/482)) ([a9b0e9b](https://github.com/onecx/onecx-portal-ui-libs/commit/a9b0e9bb8aa8699a3cd5033150f8477d47cbdf82))
* select button accessibility workaround ([#500](https://github.com/onecx/onecx-portal-ui-libs/issues/500)) ([3c24a16](https://github.com/onecx/onecx-portal-ui-libs/commit/3c24a16a4db7a2d8e12e765e643f4cef0a5436ad))

### Bug Fixes

* add caret to @angular-architects/module-federation in peer depen… ([#494](https://github.com/onecx/onecx-portal-ui-libs/issues/494)) ([180df0e](https://github.com/onecx/onecx-portal-ui-libs/commit/180df0e89143d2f33a522c89aa97219e5332fe43))
* css styling regarding accessibility ([#511](https://github.com/onecx/onecx-portal-ui-libs/issues/511)) ([c925e3c](https://github.com/onecx/onecx-portal-ui-libs/commit/c925e3cb3ffa3ab64168b1ecb357415c02c2153b))
* refactor page not found component ([#501](https://github.com/onecx/onecx-portal-ui-libs/issues/501)) ([8c11c71](https://github.com/onecx/onecx-portal-ui-libs/commit/8c11c715d72fa1b398b7eafeff9d32076258d08c))

### Chores

* **deps-dev:** bump @storybook/addon-essentials from 8.3.2 to 8.3.3 ([#506](https://github.com/onecx/onecx-portal-ui-libs/issues/506)) ([8677eb3](https://github.com/onecx/onecx-portal-ui-libs/commit/8677eb349ea58f8db1ad145885bc95974f79c391))
* **deps-dev:** bump @types/node from 22.5.4 to 22.7.1 ([#503](https://github.com/onecx/onecx-portal-ui-libs/issues/503)) ([935967d](https://github.com/onecx/onecx-portal-ui-libs/commit/935967d8f5b694327119d04100055f2868b97e30))
* **deps-dev:** bump msw from 2.4.4 to 2.4.9 ([#498](https://github.com/onecx/onecx-portal-ui-libs/issues/498)) ([e8a20a6](https://github.com/onecx/onecx-portal-ui-libs/commit/e8a20a65b63e9eb64f025d68c37234b6e29bbea3))
* **deps-dev:** bump postcss from 8.4.45 to 8.4.47 ([#499](https://github.com/onecx/onecx-portal-ui-libs/issues/499)) ([d1891c4](https://github.com/onecx/onecx-portal-ui-libs/commit/d1891c44354568424bf9df49591fff25b7b9e450))
* **deps:** bump the angular group across 1 directory with 18 updates ([#510](https://github.com/onecx/onecx-portal-ui-libs/issues/510)) ([c0daf31](https://github.com/onecx/onecx-portal-ui-libs/commit/c0daf318fcc46205c5d4c21bc406f10be933050f))
* **deps:** bump tslib from 2.6.3 to 2.7.0 ([#461](https://github.com/onecx/onecx-portal-ui-libs/issues/461)) ([b8cf166](https://github.com/onecx/onecx-portal-ui-libs/commit/b8cf1669fc597cd0923c6ad8c1aab753b6ae6676))

## [5.12.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.12.1...v5.12.2) (2024-09-24)

### Bug Fixes

* p-calendar, p-button accessibility focus selection ([#488](https://github.com/onecx/onecx-portal-ui-libs/issues/488)) ([d1c7c11](https://github.com/onecx/onecx-portal-ui-libs/commit/d1c7c116190cbd79257b6a0b8522ce9d9469d532))

## [5.12.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.11.1...v5.12.0) (2024-09-20)

### Features

* allow hiding of selectAll checkbox & fix initial selection of disabled table rows ([#479](https://github.com/onecx/onecx-portal-ui-libs/issues/479)) ([9097001](https://github.com/onecx/onecx-portal-ui-libs/commit/90970014bf676f4abdb795fc316945896174bf8a))

### Chores

* **deps-dev:** bump @schematics/angular from 18.1.4 to 18.2.4 ([#468](https://github.com/onecx/onecx-portal-ui-libs/issues/468)) ([88d4614](https://github.com/onecx/onecx-portal-ui-libs/commit/88d46144d4103ac1d42b0ba75482125ab27c23f1))
* **deps-dev:** bump postcss-preset-env from 10.0.1 to 10.0.3 ([#477](https://github.com/onecx/onecx-portal-ui-libs/issues/477)) ([e6aea7f](https://github.com/onecx/onecx-portal-ui-libs/commit/e6aea7f8eee07b235936a1b230e0f5e539eef7de))
* **deps:** bump the angular group with 12 updates ([#476](https://github.com/onecx/onecx-portal-ui-libs/issues/476)) ([f1c8704](https://github.com/onecx/onecx-portal-ui-libs/commit/f1c8704f60c84d9937a133f25128e2e3bb5dd577))
* **deps:** bump the angular group with 16 updates ([#480](https://github.com/onecx/onecx-portal-ui-libs/issues/480)) ([236e2c4](https://github.com/onecx/onecx-portal-ui-libs/commit/236e2c45352dfc1b2b100da20e40840db888945f))

## [5.11.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.11.0...v5.11.1) (2024-09-17)

### Bug Fixes

* use different token for release ([#475](https://github.com/onecx/onecx-portal-ui-libs/issues/475)) ([5ba9cd8](https://github.com/onecx/onecx-portal-ui-libs/commit/5ba9cd88b7710c28b8455b323ca88fa4d2a90403))

## [5.10.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.6...v5.10.0) (2024-09-06)

### Features

* add searchCriteriaNotEmptyValidator ([#441](https://github.com/onecx/onecx-portal-ui-libs/issues/441)) ([a2fc73e](https://github.com/onecx/onecx-portal-ui-libs/commit/a2fc73e60b3a12722df592b764161cedde3ba651))

### Bug Fixes

* add git committer name and email to release job ([#443](https://github.com/onecx/onecx-portal-ui-libs/issues/443)) ([66733b7](https://github.com/onecx/onecx-portal-ui-libs/commit/66733b77847113577c46aa6e7ef1c5805c9722e1))

## [5.9.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.5...v5.9.6) (2024-09-06)

### Bug Fixes

* add git env variables for semantic release, delete merge nx pr workflow ([#442](https://github.com/onecx/onecx-portal-ui-libs/issues/442)) ([ce9d9f3](https://github.com/onecx/onecx-portal-ui-libs/commit/ce9d9f3e7e66f0ad1a2d8e5f9833f7c1293622aa))
* ignore nx libs ([#440](https://github.com/onecx/onecx-portal-ui-libs/issues/440)) ([62fb1bf](https://github.com/onecx/onecx-portal-ui-libs/commit/62fb1bf7db7bd445371eaa0ce8efcbd372d84eca))

### Chores

* add workflow to auto merge dependabot angular PRs ([f91fa98](https://github.com/onecx/onecx-portal-ui-libs/commit/f91fa9804a7cb92f20056e6471e7a7723f1e20a6))
* add workflow to rebase and merge nx PRs ([6d27695](https://github.com/onecx/onecx-portal-ui-libs/commit/6d2769517b3826ee3591280e519702af4d32a0d0))

## [5.9.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.4...v5.9.5) (2024-09-03)

### Bug Fixes

* only show displayed columns in list grid sorting options ([#436](https://github.com/onecx/onecx-portal-ui-libs/issues/436)) ([33c0559](https://github.com/onecx/onecx-portal-ui-libs/commit/33c0559710856c145a9da0bac807f36a0de8ce6c))

## [5.9.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.3...v5.9.4) (2024-08-30)

### Bug Fixes

* connectRouter fix ([#433](https://github.com/onecx/onecx-portal-ui-libs/issues/433)) ([06c2bdb](https://github.com/onecx/onecx-portal-ui-libs/commit/06c2bdb3047cc97716b21574ce64822972256f6b))

## [5.9.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.2...v5.9.3) (2024-08-30)

### Bug Fixes

* fix change ngrx build output structure ([#432](https://github.com/onecx/onecx-portal-ui-libs/issues/432)) ([ab409fc](https://github.com/onecx/onecx-portal-ui-libs/commit/ab409fc4d017f3544985ba21564b777d91036dc4))

## [5.9.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.1...v5.9.2) (2024-08-28)

### Bug Fixes

* connectRouter using fragment ([#428](https://github.com/onecx/onecx-portal-ui-libs/issues/428)) ([9e36673](https://github.com/onecx/onecx-portal-ui-libs/commit/9e366733613341e09e77a026d666afdac94985f8))

## [5.9.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.9.0...v5.9.1) (2024-08-28)

### Bug Fixes

* add license file ([#427](https://github.com/onecx/onecx-portal-ui-libs/issues/427)) ([90b43ab](https://github.com/onecx/onecx-portal-ui-libs/commit/90b43ab4c8b7aba11bd798f2d4747f226de04052))

## [5.9.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.8.0...v5.9.0) (2024-08-26)

### Features

* create ngrx-accelerator ([#399](https://github.com/onecx/onecx-portal-ui-libs/issues/399)) ([d3007a1](https://github.com/onecx/onecx-portal-ui-libs/commit/d3007a1a2ab5b743b00e5bfdf63aab6149809ea0))
* publish UI state change events for lib components ([#395](https://github.com/onecx/onecx-portal-ui-libs/issues/395)) ([622ed48](https://github.com/onecx/onecx-portal-ui-libs/commit/622ed48221849c418e4f8c4a2f72ea139be30e17))

## [5.8.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.7.0...v5.8.0) (2024-08-23)

### Features

* filter templates for data-table ([#416](https://github.com/onecx/onecx-portal-ui-libs/issues/416)) ([ff38854](https://github.com/onecx/onecx-portal-ui-libs/commit/ff3885410499476e25e6e95a286af32ed45a1769))

### Bug Fixes

* add Apache 2.0 open source license ([#420](https://github.com/onecx/onecx-portal-ui-libs/issues/420)) ([8126189](https://github.com/onecx/onecx-portal-ui-libs/commit/8126189dd0dccbe4fabad57582f53ae700fa259a))

## [5.7.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.6.0...v5.7.0) (2024-08-22)

### Features

* default list view refactor, new way of templating ([#400](https://github.com/onecx/onecx-portal-ui-libs/issues/400)) ([b61da4b](https://github.com/onecx/onecx-portal-ui-libs/commit/b61da4bf182400510200c11d22f768c8fdac5eee))

### Bug Fixes

* fix nx migration and improve storybook action handling ([#418](https://github.com/onecx/onecx-portal-ui-libs/issues/418)) ([e141e4f](https://github.com/onecx/onecx-portal-ui-libs/commit/e141e4f29d2d5d620a872b383123f3100a7b8a1d))

## [5.6.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.5.0...v5.6.0) (2024-08-22)

### Features

* add workspace displayname ([#417](https://github.com/onecx/onecx-portal-ui-libs/issues/417)) ([8aa60a0](https://github.com/onecx/onecx-portal-ui-libs/commit/8aa60a0a94791764652b7d2b1957976e45813927))

### Bug Fixes

* prevent p-menu item text from wrapping ([#415](https://github.com/onecx/onecx-portal-ui-libs/issues/415)) ([3a01639](https://github.com/onecx/onecx-portal-ui-libs/commit/3a016395e3335a9a850fcca8d197210014a883d1))

## [5.5.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.4.0...v5.5.0) (2024-08-20)

### Features

* allow disable of row selection ([#406](https://github.com/onecx/onecx-portal-ui-libs/issues/406)) ([7ff7b50](https://github.com/onecx/onecx-portal-ui-libs/commit/7ff7b505180bf61f48868ae3da083d0c53d945ee))
* remote component - slot - slot owner binding ([#352](https://github.com/onecx/onecx-portal-ui-libs/issues/352)) ([3e06fc2](https://github.com/onecx/onecx-portal-ui-libs/commit/3e06fc2235f2a8d6c072e57770dcb30c4babe814))

## [5.4.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.3.2...v5.4.0) (2024-08-19)

### Features

* added function for check if url exists ([0e09d20](https://github.com/onecx/onecx-portal-ui-libs/commit/0e09d20d9326ede9f2b7330a73f439658ec302b7))

### Bug Fixes

* add length getter to DynamicLocaleId ([#393](https://github.com/onecx/onecx-portal-ui-libs/issues/393)) ([d4b373d](https://github.com/onecx/onecx-portal-ui-libs/commit/d4b373d5c9597bbbdd613b6608b09eae196acd70))
* fix search header layout ([#410](https://github.com/onecx/onecx-portal-ui-libs/issues/410)) ([23f7d2b](https://github.com/onecx/onecx-portal-ui-libs/commit/23f7d2b7951add1b0dace421577412f0bcdf95d1))
* remove unnecessary page header button padding ([#408](https://github.com/onecx/onecx-portal-ui-libs/issues/408)) ([e93dc11](https://github.com/onecx/onecx-portal-ui-libs/commit/e93dc11538e5eda78a94438ba39d1331506cf49f))

### Chores

* **deps-dev:** bump @storybook/addon-a11y from 8.2.6 to 8.2.8 ([#388](https://github.com/onecx/onecx-portal-ui-libs/issues/388)) ([b34bc6d](https://github.com/onecx/onecx-portal-ui-libs/commit/b34bc6d9d05214232217c28f2e0f30e9ded8a196))
* **deps-dev:** bump @storybook/addon-essentials from 8.2.7 to 8.2.8 ([#381](https://github.com/onecx/onecx-portal-ui-libs/issues/381)) ([fea8fa4](https://github.com/onecx/onecx-portal-ui-libs/commit/fea8fa4d9c5c1e2ac5a06bafabd31507f1a9af19))
* **deps-dev:** bump @storybook/angular from 8.2.6 to 8.2.8 ([#384](https://github.com/onecx/onecx-portal-ui-libs/issues/384)) ([8d719f2](https://github.com/onecx/onecx-portal-ui-libs/commit/8d719f2c2fff5e4da0930ba3fabac8c6dde3e7b8))
* **deps-dev:** bump @storybook/angular from 8.2.8 to 8.2.9 ([#397](https://github.com/onecx/onecx-portal-ui-libs/issues/397)) ([49cfb8a](https://github.com/onecx/onecx-portal-ui-libs/commit/49cfb8a1e23f6e9fe0b18513b5e9ee86b3ca82ca))
* **deps-dev:** bump @storybook/core-server from 8.2.7 to 8.2.8 ([#389](https://github.com/onecx/onecx-portal-ui-libs/issues/389)) ([8168b64](https://github.com/onecx/onecx-portal-ui-libs/commit/8168b64c5a72434126abcfb54007c746c8fcd68b))
* **deps-dev:** bump @swc/core from 1.6.13 to 1.7.6 ([#373](https://github.com/onecx/onecx-portal-ui-libs/issues/373)) ([39abfb6](https://github.com/onecx/onecx-portal-ui-libs/commit/39abfb624a150b2f42cd0eaea268e6d9cd8d6ed7))
* **deps-dev:** bump @swc/core from 1.7.6 to 1.7.10 ([#398](https://github.com/onecx/onecx-portal-ui-libs/issues/398)) ([c7ce3f8](https://github.com/onecx/onecx-portal-ui-libs/commit/c7ce3f8d409b44f2144f59c3b85a004c3e23fb72))
* **deps-dev:** bump @types/node from 22.1.0 to 22.4.0 ([#407](https://github.com/onecx/onecx-portal-ui-libs/issues/407)) ([5553278](https://github.com/onecx/onecx-portal-ui-libs/commit/55532787240a686dae876dad3d16ff811738987e))
* **deps-dev:** bump jest-preset-angular from 14.1.1 to 14.2.2 ([#387](https://github.com/onecx/onecx-portal-ui-libs/issues/387)) ([0d5705b](https://github.com/onecx/onecx-portal-ui-libs/commit/0d5705be68f4441bd7426abc49ffd71d595d4993))
* **deps-dev:** bump ng-packagr from 18.1.0 to 18.2.0 ([#403](https://github.com/onecx/onecx-portal-ui-libs/issues/403)) ([02b6bcf](https://github.com/onecx/onecx-portal-ui-libs/commit/02b6bcf34d378ab2e774531d82c5ec9b2199bcdc))
* **deps-dev:** bump postcss from 8.4.40 to 8.4.41 ([#372](https://github.com/onecx/onecx-portal-ui-libs/issues/372)) ([1357858](https://github.com/onecx/onecx-portal-ui-libs/commit/1357858d0e586257a892565d9396212ca1ddeb90))
* **deps-dev:** bump postcss-preset-env from 10.0.0 to 10.0.1 ([#404](https://github.com/onecx/onecx-portal-ui-libs/issues/404)) ([2a1bd3a](https://github.com/onecx/onecx-portal-ui-libs/commit/2a1bd3a9ad60e3fc456e5428c93a8dc8e0f40f95))
* **deps-dev:** bump postcss-preset-env from 9.5.16 to 10.0.0 ([#385](https://github.com/onecx/onecx-portal-ui-libs/issues/385)) ([79827d3](https://github.com/onecx/onecx-portal-ui-libs/commit/79827d3ffef3edab2945f88dbf5e0c900d7ad6a7))
* **deps-dev:** bump the angular group with 3 updates ([#396](https://github.com/onecx/onecx-portal-ui-libs/issues/396)) ([dda43c1](https://github.com/onecx/onecx-portal-ui-libs/commit/dda43c12f8105e83ffad05a09e3559a613073006))
* **deps-dev:** bump ts-jest from 29.2.3 to 29.2.4 ([#383](https://github.com/onecx/onecx-portal-ui-libs/issues/383)) ([7c44fb8](https://github.com/onecx/onecx-portal-ui-libs/commit/7c44fb869603553b77ac099e53b00ad4829b249e))
* **deps:** bump axios from 1.7.2 to 1.7.3 ([#371](https://github.com/onecx/onecx-portal-ui-libs/issues/371)) ([ff3d015](https://github.com/onecx/onecx-portal-ui-libs/commit/ff3d0157d5f081c95ae460f560b5c8e30b008b4f))
* **deps:** bump primeng from 17.18.6 to 17.18.8 ([#379](https://github.com/onecx/onecx-portal-ui-libs/issues/379)) ([21d4473](https://github.com/onecx/onecx-portal-ui-libs/commit/21d4473b447b2cd52c649dd884675164ca7d81b5))
* **deps:** bump the angular group across 1 directory with 17 updates ([#405](https://github.com/onecx/onecx-portal-ui-libs/issues/405)) ([749768b](https://github.com/onecx/onecx-portal-ui-libs/commit/749768b4f2c18a72447daadf05cf219a56c5971f))
* **deps:** bump the angular group with 17 updates ([#380](https://github.com/onecx/onecx-portal-ui-libs/issues/380)) ([0626afe](https://github.com/onecx/onecx-portal-ui-libs/commit/0626afed19557a58f10ea262e47e3ff0a2602a0b))
* **deps:** bump zone.js from 0.14.8 to 0.14.10 ([#386](https://github.com/onecx/onecx-portal-ui-libs/issues/386)) ([3e888a4](https://github.com/onecx/onecx-portal-ui-libs/commit/3e888a4864c6de9b20182e7b51155d1cb7df8b21))

## [5.3.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.3.1...v5.3.2) (2024-08-08)

### Bug Fixes

* fixed route matcher for webcomponents ([#376](https://github.com/onecx/onecx-portal-ui-libs/issues/376)) ([cadbc6a](https://github.com/onecx/onecx-portal-ui-libs/commit/cadbc6a321fb0cb014d3e387dee915f46cc8cc43))

### Chores

* **deps-dev:** bump @storybook/addon-essentials from 8.2.6 to 8.2.7 ([#364](https://github.com/onecx/onecx-portal-ui-libs/issues/364)) ([9509cfc](https://github.com/onecx/onecx-portal-ui-libs/commit/9509cfc42c444d224352d61081d55cb3b2e52f86))

## [5.3.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.3.0...v5.3.1) (2024-08-06)

### Bug Fixes

* fixed accessibilty issues for pageHeaderComponent ([#330](https://github.com/onecx/onecx-portal-ui-libs/issues/330)) ([f162a23](https://github.com/onecx/onecx-portal-ui-libs/commit/f162a23725f03a0265e252852c60d508892202f6))

### Chores

* [nx migration] changes ([#358](https://github.com/onecx/onecx-portal-ui-libs/issues/358)) ([7cd1bf5](https://github.com/onecx/onecx-portal-ui-libs/commit/7cd1bf51166170ecb210ee16e8cdec501522eb62))
* **deps-dev:** bump @schematics/angular from 18.0.7 to 18.1.3 ([#360](https://github.com/onecx/onecx-portal-ui-libs/issues/360)) ([96efab1](https://github.com/onecx/onecx-portal-ui-libs/commit/96efab1d041c52ca09d06531e2298c3003510093))
* **deps-dev:** bump @storybook/core-server from 8.2.6 to 8.2.7 ([#362](https://github.com/onecx/onecx-portal-ui-libs/issues/362)) ([fc5d713](https://github.com/onecx/onecx-portal-ui-libs/commit/fc5d713ba148d10efcd0d6dc081ad98facca8f09))
* **deps-dev:** bump @types/node from 20.14.12 to 22.1.0 ([#365](https://github.com/onecx/onecx-portal-ui-libs/issues/365)) ([ab3a795](https://github.com/onecx/onecx-portal-ui-libs/commit/ab3a795f3d5be4045782e66115003ef35f23e15f))
* **deps-dev:** bump @typescript-eslint/parser from 7.17.0 to 7.18.0 ([#368](https://github.com/onecx/onecx-portal-ui-libs/issues/368)) ([a522d28](https://github.com/onecx/onecx-portal-ui-libs/commit/a522d28c96014e6312c04c5ad4720edd12d991fa))
* **deps-dev:** bump msw from 2.3.4 to 2.3.5 ([#367](https://github.com/onecx/onecx-portal-ui-libs/issues/367)) ([ea8d5b4](https://github.com/onecx/onecx-portal-ui-libs/commit/ea8d5b42516061328c07fcaf5d82ab3fc74480ab))
* **deps:** bump the angular group with 20 updates ([#359](https://github.com/onecx/onecx-portal-ui-libs/issues/359)) ([78a97e5](https://github.com/onecx/onecx-portal-ui-libs/commit/78a97e503a155b5099d7922aef33bf2c7c2645c0))

## [5.3.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.2.0...v5.3.0) (2024-08-01)

### Features

* breadcrumb service manual breadcrumbs as topic ([#353](https://github.com/onecx/onecx-portal-ui-libs/issues/353)) ([22b4f23](https://github.com/onecx/onecx-portal-ui-libs/commit/22b4f236a5a70893e4f95612f5cd2be4b4eadd38))
* reset selected page on data change and filter change ([#349](https://github.com/onecx/onecx-portal-ui-libs/issues/349)) ([ec7f18d](https://github.com/onecx/onecx-portal-ui-libs/commit/ec7f18d638ab9ce5d6538f50246619d3953575d0))
* search and reset buttons can be disabled ([#347](https://github.com/onecx/onecx-portal-ui-libs/issues/347)) ([e60cb93](https://github.com/onecx/onecx-portal-ui-libs/commit/e60cb932f0e8ed467e74f04ec7789161639bd39a))

### Bug Fixes

* P002271 7753/refactoring get url ([#354](https://github.com/onecx/onecx-portal-ui-libs/issues/354)) ([2aa92fd](https://github.com/onecx/onecx-portal-ui-libs/commit/2aa92fd99619c327f57fae4ac13f4aeb5cc42ecb))

## [5.2.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.5...v5.2.0) (2024-07-29)

### Features

* permission checker is optional for permission directive ([#346](https://github.com/onecx/onecx-portal-ui-libs/issues/346)) ([7de9fd8](https://github.com/onecx/onecx-portal-ui-libs/commit/7de9fd853679421cf2331c44db6807aa19efd87a))

### Bug Fixes

* additional fixes v5 styling ([#345](https://github.com/onecx/onecx-portal-ui-libs/issues/345)) ([58bfa99](https://github.com/onecx/onecx-portal-ui-libs/commit/58bfa99edb790d8218e76c438c42bf86941ca2cc))

## [5.1.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.4...v5.1.5) (2024-07-29)

### Bug Fixes

* additional fixes for v5 ([#331](https://github.com/onecx/onecx-portal-ui-libs/issues/331)) ([4c2088b](https://github.com/onecx/onecx-portal-ui-libs/commit/4c2088b635b559d4f8ec0ddaf85141ef91fd0176))

## [5.1.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.3...v5.1.4) (2024-07-28)

### Bug Fixes

* package json lib versions ([#342](https://github.com/onecx/onecx-portal-ui-libs/issues/342)) ([b9528ab](https://github.com/onecx/onecx-portal-ui-libs/commit/b9528abe060bc9f0d60e3529d0cbfe1035c84e38))
* sorting and filtering in data table view fix ([#339](https://github.com/onecx/onecx-portal-ui-libs/issues/339)) ([89337bd](https://github.com/onecx/onecx-portal-ui-libs/commit/89337bdb7198a6c97f791cca185549eb4b0f1d51))
* update angular versions ([#340](https://github.com/onecx/onecx-portal-ui-libs/issues/340)) ([be5ecd7](https://github.com/onecx/onecx-portal-ui-libs/commit/be5ecd781ddce8dc2b2fae43089e8e6b0ab45976))

## [5.1.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.2...v5.1.3) (2024-07-26)

### Bug Fixes

* correctly inject LOCALE_ID in angular-accelerator.module ([#337](https://github.com/onecx/onecx-portal-ui-libs/issues/337)) ([2369875](https://github.com/onecx/onecx-portal-ui-libs/commit/2369875b717ff71e034ca476040d2bbc7e8cb1fe))

## [5.1.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.1...v5.1.2) (2024-07-24)

### Bug Fixes

* fix output.css.map ([#336](https://github.com/onecx/onecx-portal-ui-libs/issues/336)) ([9fdd049](https://github.com/onecx/onecx-portal-ui-libs/commit/9fdd049f5045227608af038ce8606de37b6b35bc))

## [5.1.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.1.0...v5.1.1) (2024-07-24)

### Refactoring

* improve webcomponent router initializer ([#332](https://github.com/onecx/onecx-portal-ui-libs/issues/332)) ([1e51f28](https://github.com/onecx/onecx-portal-ui-libs/commit/1e51f28e59cdee7d7147dd49af537930173b940e))

## [5.1.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.0.1...v5.1.0) (2024-07-23)

### Features

* dialog can have custom buttons ([#326](https://github.com/onecx/onecx-portal-ui-libs/issues/326)) ([c61a79d](https://github.com/onecx/onecx-portal-ui-libs/commit/c61a79d5e8bb00aa0f2edf5f4c3a1ee31bf3e78b))

### Bug Fixes

* fix overflow menu display bug for table + list grid ([#327](https://github.com/onecx/onecx-portal-ui-libs/issues/327)) ([20f940a](https://github.com/onecx/onecx-portal-ui-libs/commit/20f940aa60f2a18d8cad931adef3d68e493724ed))

## [5.0.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v5.0.0...v5.0.1) (2024-07-18)

### Bug Fixes

* update lib versions in every peerDependencies ([#325](https://github.com/onecx/onecx-portal-ui-libs/issues/325)) ([155d869](https://github.com/onecx/onecx-portal-ui-libs/commit/155d8698b67e105f7974bbb4b33a52045e722411))

## [5.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.43.1...v5.0.0) (2024-07-18)

### ⚠ BREAKING CHANGES

* update angular version (#306)

### Features

* update angular version ([#306](https://github.com/onecx/onecx-portal-ui-libs/issues/306)) ([01e0211](https://github.com/onecx/onecx-portal-ui-libs/commit/01e0211d02457e150b9f323216318fdaba4421f0))

## [4.43.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.43.0...v4.43.1) (2024-07-18)


### Bug Fixes

* add missing renames in data-view component ([#324](https://github.com/onecx/onecx-portal-ui-libs/issues/324)) ([d35cf25](https://github.com/onecx/onecx-portal-ui-libs/commit/d35cf25457aa4c0a362927c1b9e53e5938ad546e))
* render template if no permission is undefined ([#313](https://github.com/onecx/onecx-portal-ui-libs/issues/313)) ([52cfe14](https://github.com/onecx/onecx-portal-ui-libs/commit/52cfe1473a15f3af52d3028922f703dc1fb4c063))

## [4.43.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.42.1...v4.43.0) (2024-07-18)


### Features

* Added service for building url by workspaces, routes and endpoints ([#319](https://github.com/onecx/onecx-portal-ui-libs/issues/319)) ([3eece0e](https://github.com/onecx/onecx-portal-ui-libs/commit/3eece0e44da3b8eddedd8032c5b436fe9b1b43d5))
* user avatar deprecated ([#299](https://github.com/onecx/onecx-portal-ui-libs/issues/299)) ([0ef7516](https://github.com/onecx/onecx-portal-ui-libs/commit/0ef7516d8c2d27ff478611745e87641f5921d4d0))


### Refactoring

* improve data view variable naming ([#317](https://github.com/onecx/onecx-portal-ui-libs/issues/317)) ([0e053e6](https://github.com/onecx/onecx-portal-ui-libs/commit/0e053e6fa9e82cc76a94e0d77679d7a182ae6254))

## [4.42.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.42.0...v4.42.1) (2024-07-17)


### Bug Fixes

* resubscribe on component or module init ([#323](https://github.com/onecx/onecx-portal-ui-libs/issues/323)) ([1071dfc](https://github.com/onecx/onecx-portal-ui-libs/commit/1071dfcf84c2c4affef46aa35953180a737bd7ba))
* **test:** correctly expose AppStateServiceMock ([#322](https://github.com/onecx/onecx-portal-ui-libs/issues/322)) ([ee65d50](https://github.com/onecx/onecx-portal-ui-libs/commit/ee65d5087c725a769b012933cf4e89d5fdae6d67))

## [4.42.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.41.0...v4.42.0) (2024-07-16)


### Features

* fix minor bugs + implement pageSizes for data components ([#309](https://github.com/onecx/onecx-portal-ui-libs/issues/309)) ([912a0a4](https://github.com/onecx/onecx-portal-ui-libs/commit/912a0a40aabd2b2c1d1b7aaec2ed171e9f6223a6))
* router unsubscribe for web components ([#318](https://github.com/onecx/onecx-portal-ui-libs/issues/318)) ([8cbaeb3](https://github.com/onecx/onecx-portal-ui-libs/commit/8cbaeb3d4d3464311b94cfdf994e9ff43dbcadeb))
* translation cache mechanism enchancement ([#316](https://github.com/onecx/onecx-portal-ui-libs/issues/316)) ([91de9e1](https://github.com/onecx/onecx-portal-ui-libs/commit/91de9e15116f08b7d0976a4af61ebe93b6e28d69))


### Bug Fixes

* add missing ng package ([#320](https://github.com/onecx/onecx-portal-ui-libs/issues/320)) ([5171261](https://github.com/onecx/onecx-portal-ui-libs/commit/51712614111583f1b0bbeea7bea8d0dfba08769f))

## [4.41.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.40.2...v4.41.0) (2024-07-11)


### Features

* add a11y plugin to storybook ([#314](https://github.com/onecx/onecx-portal-ui-libs/issues/314)) ([14281b6](https://github.com/onecx/onecx-portal-ui-libs/commit/14281b62fbc3bb3c4ee8212d372e06ddbe07c9c4))


### Bug Fixes

* fix test ([43d9ac6](https://github.com/onecx/onecx-portal-ui-libs/commit/43d9ac6eaaaacd714421152594365043400ce391))
* fixed translation cache loading ([28ba600](https://github.com/onecx/onecx-portal-ui-libs/commit/28ba6001ddfb47a4b44635977893528ad9193786))
* id for mfe ([2eb208f](https://github.com/onecx/onecx-portal-ui-libs/commit/2eb208f6ed11852337fd61a657798affe9ec3a3d))
* restore connectRouter function ([404b861](https://github.com/onecx/onecx-portal-ui-libs/commit/404b861de6b377a0d494a9f6a0a5124b2de45dd9))


### Refactoring

* lint ([bf7dcf5](https://github.com/onecx/onecx-portal-ui-libs/commit/bf7dcf535d9fff38b71ace28caeb7411e0fe9cd4))

## [4.40.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.40.1...v4.40.2) (2024-07-05)


### Bug Fixes

* fix broken webcomponent routing ([#312](https://github.com/onecx/onecx-portal-ui-libs/issues/312)) ([fcfaece](https://github.com/onecx/onecx-portal-ui-libs/commit/fcfaece543ebe1775dd83c37ed8f677139999913))

## [4.40.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.40.0...v4.40.1) (2024-07-05)


### Bug Fixes

* connect remote component router to angular router ([#311](https://github.com/onecx/onecx-portal-ui-libs/issues/311)) ([71dcc86](https://github.com/onecx/onecx-portal-ui-libs/commit/71dcc8641985b01a7327517c2337a391669ac67c))

## [4.40.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.39.0...v4.40.0) (2024-07-04)


### Features

* change styling of dialog buttons ([#307](https://github.com/onecx/onecx-portal-ui-libs/issues/307)) ([9b9d594](https://github.com/onecx/onecx-portal-ui-libs/commit/9b9d5940d49f25c1d8c8ec6c652a74a44a4e83d2))


### Bug Fixes

* add location observer to fix webcomponent routing ([#310](https://github.com/onecx/onecx-portal-ui-libs/issues/310)) ([9ab9389](https://github.com/onecx/onecx-portal-ui-libs/commit/9ab9389f0cf46fe5582d1eb3f6869b5c42708b8b))
* fix for export data service ([#308](https://github.com/onecx/onecx-portal-ui-libs/issues/308)) ([756ec90](https://github.com/onecx/onecx-portal-ui-libs/commit/756ec9043a5ef90b3d1301fa32e4c9e0b659e000))
* using angular-webcomponents space instead of plain window ([#305](https://github.com/onecx/onecx-portal-ui-libs/issues/305)) ([d338d83](https://github.com/onecx/onecx-portal-ui-libs/commit/d338d83aafee21c5f958c289c354941579da2fd3))

## [4.39.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.38.0...v4.39.0) (2024-07-02)


### Features

* date and dialog tweaks ([#302](https://github.com/onecx/onecx-portal-ui-libs/issues/302)) ([501a054](https://github.com/onecx/onecx-portal-ui-libs/commit/501a0541826e7044084e58e082476d1a4ce1ab85))


### Bug Fixes

* custom module bootstrap with router ([#304](https://github.com/onecx/onecx-portal-ui-libs/issues/304)) ([985a53e](https://github.com/onecx/onecx-portal-ui-libs/commit/985a53ef0e36a4ed332f642dfd8d9ba8a6804119))

## [4.38.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.37.1...v4.38.0) (2024-07-02)


### Features

* revert multi version functionality ([#303](https://github.com/onecx/onecx-portal-ui-libs/issues/303)) ([6f677bd](https://github.com/onecx/onecx-portal-ui-libs/commit/6f677bde047e6ee107de90a10d9454df777df85b))


### Bug Fixes

* fixed removal of column leading to no refresh ([#300](https://github.com/onecx/onecx-portal-ui-libs/issues/300)) ([47ee1c9](https://github.com/onecx/onecx-portal-ui-libs/commit/47ee1c96de07a20deffa956f4fc682e96b4dfeeb))

## [4.37.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.37.0...v4.37.1) (2024-07-01)


### Bug Fixes

* **startsWith matcher:** slice all url segments including items before mfe baseHref  ([#301](https://github.com/onecx/onecx-portal-ui-libs/issues/301)) ([ebf4413](https://github.com/onecx/onecx-portal-ui-libs/commit/ebf441331699c069f370be9691dbe8cda624ab7b))

## [4.37.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.36.0...v4.37.0) (2024-07-01)


### Features

* breadcrumbs for webcomponents ([#290](https://github.com/onecx/onecx-portal-ui-libs/issues/290)) ([eece99e](https://github.com/onecx/onecx-portal-ui-libs/commit/eece99eec6a36524360fb663a592ed48291abed6))
* webcomponents utils ([#295](https://github.com/onecx/onecx-portal-ui-libs/issues/295)) ([eedd081](https://github.com/onecx/onecx-portal-ui-libs/commit/eedd081c9b4b20301c9c103dc47f8fd1d805748d))

## [4.36.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.35.0...v4.36.0) (2024-06-28)


### Features

* conditionally hide/disable additional actions ([#297](https://github.com/onecx/onecx-portal-ui-libs/issues/297)) ([fb5ddc9](https://github.com/onecx/onecx-portal-ui-libs/commit/fb5ddc9262c502699a022883215ac0d399a48945))
* optionally place additional actions in overflow menu ([#298](https://github.com/onecx/onecx-portal-ui-libs/issues/298)) ([27f0f2d](https://github.com/onecx/onecx-portal-ui-libs/commit/27f0f2da460820f7addc88f79084f721728b76e0))

## [4.35.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.34.0...v4.35.0) (2024-06-27)


### Features

* fix styling issues for page header detail values + add ability to specify icon styles ([#294](https://github.com/onecx/onecx-portal-ui-libs/issues/294)) ([08d79c3](https://github.com/onecx/onecx-portal-ui-libs/commit/08d79c3a33336e0a0bfcdeafc3393e89362ca169))


### Bug Fixes

* fix csv exports by escaping delimiters ([#287](https://github.com/onecx/onecx-portal-ui-libs/issues/287)) ([76eb1dc](https://github.com/onecx/onecx-portal-ui-libs/commit/76eb1dc0417962f7d6fd41e33895ec863ac66aae))
* fix ocx-content-container spacing ([#279](https://github.com/onecx/onecx-portal-ui-libs/issues/279)) ([409bc5d](https://github.com/onecx/onecx-portal-ui-libs/commit/409bc5dfafcee2adeac4666dcc107a4faff53973))

## [4.34.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.33.3...v4.34.0) (2024-06-26)


### Features

* angular-webcomponents init ([4bab9ce](https://github.com/onecx/onecx-portal-ui-libs/commit/4bab9ce120d69ae2bc61154971c99a12b15a0126))
* angular-webcomponents prepared ([1e9c237](https://github.com/onecx/onecx-portal-ui-libs/commit/1e9c237ff58e72e6fc6d3092eba1f46fa71c9984))
* dialog-service configuration ([9775472](https://github.com/onecx/onecx-portal-ui-libs/commit/9775472a65b69ad3ee7f0566bf11311041b30f01))
* props passing to webcomponents ([b6da099](https://github.com/onecx/onecx-portal-ui-libs/commit/b6da099bb0f683b57ca049b8b65cf667f90e06f5))
* type check in remote config passing ([a36f141](https://github.com/onecx/onecx-portal-ui-libs/commit/a36f1410e88e9d7033055a4a2f0f78a6b12ecf65))


### Bug Fixes

* harness fix ([36f3ea2](https://github.com/onecx/onecx-portal-ui-libs/commit/36f3ea2ebd2516a67df5d7532d4de8be7c3e484b))
* lint ([7f83d14](https://github.com/onecx/onecx-portal-ui-libs/commit/7f83d14242facd8eb4004077d4cdfd475cfe09e3))
* lint fix ([488a65c](https://github.com/onecx/onecx-portal-ui-libs/commit/488a65cc3a26bc99cbd02ecc6c42b2478c48de54))
* paginator appended to body ([3877f8f](https://github.com/onecx/onecx-portal-ui-libs/commit/3877f8f16ae59979962a0f501bd2d251523f1acf))


### Refactoring

* change deprecated message ([3c896d0](https://github.com/onecx/onecx-portal-ui-libs/commit/3c896d05fdf2a38439a00deeaca32f2f2c9cebd4))
* moved remote-webcomponent interface to angular-remote-components ([547fd12](https://github.com/onecx/onecx-portal-ui-libs/commit/547fd127a1cdbdc73579ad4e7f7e4daccf6a4a95))

## [4.33.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.33.2...v4.33.3) (2024-06-25)


### Bug Fixes

* re-add missing translation handler ([71fb671](https://github.com/onecx/onecx-portal-ui-libs/commit/71fb67103aef02ad463480a3c13f8c1bb2c03340))

## [4.33.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.33.1...v4.33.2) (2024-06-24)


### Bug Fixes

* tooltips set for correct buttons ([57899e5](https://github.com/onecx/onecx-portal-ui-libs/commit/57899e573199aa7c6a09c66eca45e89d818286ce))

## [4.33.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.33.0...v4.33.1) (2024-06-24)


### Bug Fixes

* more cleanup ([86fbdef](https://github.com/onecx/onecx-portal-ui-libs/commit/86fbdef091dd9db83e93fbdef2ae574a3ca18b9b))
* removed forRoot for TranslateModule import ([8a3c418](https://github.com/onecx/onecx-portal-ui-libs/commit/8a3c4184397482b771be9e1acef3f45d48144be6))
* removed unused authService from standalone initializer ([db91449](https://github.com/onecx/onecx-portal-ui-libs/commit/db9144992b99f42380f888644fea1f82dc469ee3))

## [4.33.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.32.1...v4.33.0) (2024-06-19)


### Features

* make page header more customizable + add grid layout capabilities ([#274](https://github.com/onecx/onecx-portal-ui-libs/issues/274)) ([fa80fe9](https://github.com/onecx/onecx-portal-ui-libs/commit/fa80fe92e2347b93ae903facae3aed1267e1247a))

## [4.32.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.32.0...v4.32.1) (2024-06-19)


### Bug Fixes

* added new line ([1dadded](https://github.com/onecx/onecx-portal-ui-libs/commit/1dadded8aff9f7896e44abcf74740f41bfcb3994))

## [4.32.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.31.1...v4.32.0) (2024-06-18)


### Features

* add first version of new deploy-storybook ci ([a57c6b7](https://github.com/onecx/onecx-portal-ui-libs/commit/a57c6b79b8d3af0e57c4599f405504c4b51aa244))
* add sb deployment action ([a2d75d5](https://github.com/onecx/onecx-portal-ui-libs/commit/a2d75d5551aa9422590375ea95c8128eae7b670d))
* add storybook build workflow ([e2b0919](https://github.com/onecx/onecx-portal-ui-libs/commit/e2b0919feddea9a28b2cadff419e59d67a846275))
* dialog service enchancements ([7a5cf7c](https://github.com/onecx/onecx-portal-ui-libs/commit/7a5cf7c813e4b935256b9b3b12c38c8a0b448b6a))


### Bug Fixes

* add unzip path ([#278](https://github.com/onecx/onecx-portal-ui-libs/issues/278)) ([0fc6806](https://github.com/onecx/onecx-portal-ui-libs/commit/0fc68062c888d95154309855a039f43c94494855))
* fix broken image in ocx src + fix storybook builds ([#272](https://github.com/onecx/onecx-portal-ui-libs/issues/272)) ([70009bb](https://github.com/onecx/onecx-portal-ui-libs/commit/70009bbe96dac863ffa988f8e88ba842b058bd8f))
* package fix ([581c9d0](https://github.com/onecx/onecx-portal-ui-libs/commit/581c9d0eb495c4217fc4c6b89e1c70f1b1db976b))
* setting login config in keycloak-auth service ([d8554d4](https://github.com/onecx/onecx-portal-ui-libs/commit/d8554d41e4ab2b1d009c9ab149d61bf6b5bc43a7))
* topic message increment correctly ([849547f](https://github.com/onecx/onecx-portal-ui-libs/commit/849547ffd5486d69068f7907f19541ee83c8f19e))


### Refactoring

* switch to more neutral sort column icon ([c9b9e8c](https://github.com/onecx/onecx-portal-ui-libs/commit/c9b9e8c98c66b17a95a4d34e1905c084d1194c3c))

## [4.31.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.31.0...v4.31.1) (2024-06-12)


### Bug Fixes

* add updateTokenIfNeeded ([#275](https://github.com/onecx/onecx-portal-ui-libs/issues/275)) ([03e8d1b](https://github.com/onecx/onecx-portal-ui-libs/commit/03e8d1b65170be16e0e27167e199b305aff4fec5))

## [4.31.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.30.1...v4.31.0) (2024-06-07)


### Features

* renaming of slot names ([#273](https://github.com/onecx/onecx-portal-ui-libs/issues/273)) ([5dfba46](https://github.com/onecx/onecx-portal-ui-libs/commit/5dfba469c6de8c5f0d6cd5adeea5a72540aa2bba))
* webcomponent loading for shell and slot ([#267](https://github.com/onecx/onecx-portal-ui-libs/issues/267)) ([44ab35e](https://github.com/onecx/onecx-portal-ui-libs/commit/44ab35ebdf51744b904a6bbd869a4d6bf56db8fb))


### Bug Fixes

* topic message warning branch uses xor ([#271](https://github.com/onecx/onecx-portal-ui-libs/issues/271)) ([cff0c03](https://github.com/onecx/onecx-portal-ui-libs/commit/cff0c03b59a142c102d292dcaa9ef89d91bc7f95))


### Refactoring

* shell app loading spinner + minor improvements in libs ([#259](https://github.com/onecx/onecx-portal-ui-libs/issues/259)) ([e723981](https://github.com/onecx/onecx-portal-ui-libs/commit/e723981e7bea409a230856a50adfcf7b6a61e7ea))

## [4.30.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.30.0...v4.30.1) (2024-06-05)


### Bug Fixes

* add space after bearer token ([#270](https://github.com/onecx/onecx-portal-ui-libs/issues/270)) ([93f1c09](https://github.com/onecx/onecx-portal-ui-libs/commit/93f1c097b0aaea336024deb0d56b60470d5c5a09))

## [4.30.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.29.0...v4.30.0) (2024-06-05)


### Features

* angular custom auth ([#269](https://github.com/onecx/onecx-portal-ui-libs/issues/269)) ([e270909](https://github.com/onecx/onecx-portal-ui-libs/commit/e270909988ba1e85c5d91c4f5ce56a908ab562e0))

## [4.29.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.28.0...v4.29.0) (2024-06-04)


### Features

* renaming of the slots ([#266](https://github.com/onecx/onecx-portal-ui-libs/issues/266)) ([13635a1](https://github.com/onecx/onecx-portal-ui-libs/commit/13635a18e545136b475a550c2a88baa2b29492ed))

## [4.28.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.27.0...v4.28.0) (2024-06-03)


### Features

* topic message id for message ordering ([#265](https://github.com/onecx/onecx-portal-ui-libs/issues/265)) ([22b8bcf](https://github.com/onecx/onecx-portal-ui-libs/commit/22b8bcf89f07e6940d15110214efa39f16ed0c3b))


### Bug Fixes

* paginator All option displayed only for one element ([#263](https://github.com/onecx/onecx-portal-ui-libs/issues/263)) ([4e71709](https://github.com/onecx/onecx-portal-ui-libs/commit/4e717090a122cac12c3b1b33ad9dd56eee52b4cf))

## [4.27.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.26.0...v4.27.0) (2024-05-28)


### Features

* CUSTOM column type for data table ([#262](https://github.com/onecx/onecx-portal-ui-libs/issues/262)) ([c15aad3](https://github.com/onecx/onecx-portal-ui-libs/commit/c15aad3394ccbd698cb33016b2d48152dec3a707))
* object details in page header can be styled ([#261](https://github.com/onecx/onecx-portal-ui-libs/issues/261)) ([ae72fc7](https://github.com/onecx/onecx-portal-ui-libs/commit/ae72fc7920c9890b9cfd1abee35588a76fac21e1))

## [4.26.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.25.1...v4.26.0) (2024-05-27)


### Features

* menu harnesses enhancements ([#260](https://github.com/onecx/onecx-portal-ui-libs/issues/260)) ([0733f33](https://github.com/onecx/onecx-portal-ui-libs/commit/0733f33d5a9c8181bc861930477ece6a495ca6eb))

## [4.25.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.25.0...v4.25.1) (2024-05-17)


### Bug Fixes

* fix for angular 17 ([#258](https://github.com/onecx/onecx-portal-ui-libs/issues/258)) ([c5ecc21](https://github.com/onecx/onecx-portal-ui-libs/commit/c5ecc2147a483735ad8f4e9af5601bb78377381d))

## [4.25.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.24.0...v4.25.0) (2024-05-16)


### Features

* make libs installable with angular 15 and 17 ([#253](https://github.com/onecx/onecx-portal-ui-libs/issues/253)) ([5f08145](https://github.com/onecx/onecx-portal-ui-libs/commit/5f081453aec1b2f94d340005b7e060018ad53c35))


### Bug Fixes

* version correction ([#257](https://github.com/onecx/onecx-portal-ui-libs/issues/257)) ([abd1348](https://github.com/onecx/onecx-portal-ui-libs/commit/abd13481f2906ae2a142b439e531f00ae012c31d))

## [4.24.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.23.2...v4.24.0) (2024-05-15)


### Features

* p-password harness ([#254](https://github.com/onecx/onecx-portal-ui-libs/issues/254)) ([32ac035](https://github.com/onecx/onecx-portal-ui-libs/commit/32ac035ab16f58c7aca9089325c00c13501a63b9))
* slot service implementation in angular-remote-components ([#251](https://github.com/onecx/onecx-portal-ui-libs/issues/251)) ([a86e682](https://github.com/onecx/onecx-portal-ui-libs/commit/a86e682dc05f12b8a84b246ee7ae0e5655a329a7))

## [4.23.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.23.1...v4.23.2) (2024-05-14)


### Bug Fixes

* fix permission issues in edge cases by... ([#252](https://github.com/onecx/onecx-portal-ui-libs/issues/252)) ([d0005dd](https://github.com/onecx/onecx-portal-ui-libs/commit/d0005ddc6e72412cce998a627ae070aed9e3837f))

## [4.23.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.23.0...v4.23.1) (2024-05-08)


### Bug Fixes

* display favicon, add shell core styles scss to fix styling of remote component headerRight ([#248](https://github.com/onecx/onecx-portal-ui-libs/issues/248)) ([5b0f784](https://github.com/onecx/onecx-portal-ui-libs/commit/5b0f78498d454479ffd178a81cc2b93699468235))

## [4.23.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.22.0...v4.23.0) (2024-05-07)


### Features

* providePortalDialogService utility function ([#245](https://github.com/onecx/onecx-portal-ui-libs/issues/245)) ([a872a97](https://github.com/onecx/onecx-portal-ui-libs/commit/a872a97b8771aec1e4ceb4a588f5ac0d6e1ad860))

## [4.22.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.21.1...v4.22.0) (2024-05-07)


### Features

* revert lib changes ([#247](https://github.com/onecx/onecx-portal-ui-libs/issues/247)) ([2348603](https://github.com/onecx/onecx-portal-ui-libs/commit/23486035e7dd517fb45fb42777ce50ab86a454c2))

## [4.21.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.21.0...v4.21.1) (2024-05-07)


### Bug Fixes

* add template for displaying things in the top center of interactive data view ([#246](https://github.com/onecx/onecx-portal-ui-libs/issues/246)) ([d1098be](https://github.com/onecx/onecx-portal-ui-libs/commit/d1098be266c6aada6b7da8a176509e5ef3f04e51))

## [4.21.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.20.2...v4.21.0) (2024-05-07)


### Features

* enable custom auth service ([#244](https://github.com/onecx/onecx-portal-ui-libs/issues/244)) ([71a9a33](https://github.com/onecx/onecx-portal-ui-libs/commit/71a9a33ccaffc279d623561db14abbf35e324f5a))
* verify that the libs are installable with angular 15 to 17 in shell ([#224](https://github.com/onecx/onecx-portal-ui-libs/issues/224)) ([c8fba75](https://github.com/onecx/onecx-portal-ui-libs/commit/c8fba754df57e6d3fa44cc5d885296f032542c1e))


### Bug Fixes

* styles imports, log permission directive, set favicon, menu stays open ([#235](https://github.com/onecx/onecx-portal-ui-libs/issues/235)) ([e02b9ec](https://github.com/onecx/onecx-portal-ui-libs/commit/e02b9ecf9b5e514ee058823ec1ab9073a5e5abe4))

## [4.20.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.20.1...v4.20.2) (2024-05-06)


### Bug Fixes

* switch to fixed @angular-devkit/architect version to fix sb build ([#237](https://github.com/onecx/onecx-portal-ui-libs/issues/237)) ([7ee894b](https://github.com/onecx/onecx-portal-ui-libs/commit/7ee894b4100c9059ce9c1e518b6ed94a60c7c850))
* token is also sent in local env, rename slot name ([#238](https://github.com/onecx/onecx-portal-ui-libs/issues/238)) ([a1664f8](https://github.com/onecx/onecx-portal-ui-libs/commit/a1664f81640a7f9c327fc9503fe37447368f94b0))

## [4.20.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.20.0...v4.20.1) (2024-05-02)


### Bug Fixes

* add missing inputs to interactive-data-view ([#236](https://github.com/onecx/onecx-portal-ui-libs/issues/236)) ([2935b98](https://github.com/onecx/onecx-portal-ui-libs/commit/2935b988c1cf6ccd684ef89cf9b950e84b2ec022))
* vertical menu indent fix ([40ef4c4](https://github.com/onecx/onecx-portal-ui-libs/commit/40ef4c49ff5a807d37127696a2487c08cb746588))

## [4.20.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.19.0...v4.20.0) (2024-04-25)


### Features

* add skeleton loaders for slot components ([#232](https://github.com/onecx/onecx-portal-ui-libs/issues/232)) ([132d441](https://github.com/onecx/onecx-portal-ui-libs/commit/132d44186dbdaeff56080c06885c7aae3a3a1145))


### Bug Fixes

* permissions loading in standalone and old shell ([#233](https://github.com/onecx/onecx-portal-ui-libs/issues/233)) ([8b3b21a](https://github.com/onecx/onecx-portal-ui-libs/commit/8b3b21a1d9fb4e6dd8c389a5a46b97ab506bf69a))

## [4.19.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.18.1...v4.19.0) (2024-04-24)


### Features

* add enum to dropdown utils ([#230](https://github.com/onecx/onecx-portal-ui-libs/issues/230)) ([447b1be](https://github.com/onecx/onecx-portal-ui-libs/commit/447b1be9cc8290e0746e439e4c2c7e9b3fec65e9))


### Bug Fixes

* temporary permission fix for standalone mode ([#231](https://github.com/onecx/onecx-portal-ui-libs/issues/231)) ([f84b823](https://github.com/onecx/onecx-portal-ui-libs/commit/f84b823c91129b911624568be0941aac1d6da042))

## [4.18.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.18.0...v4.18.1) (2024-04-23)


### Bug Fixes

* if only additionalActions are set, then show them in actions column too ([#229](https://github.com/onecx/onecx-portal-ui-libs/issues/229)) ([67140eb](https://github.com/onecx/onecx-portal-ui-libs/commit/67140ebeac8fa1b99779043ae8c2cb007e63a317))

## [4.18.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.17.1...v4.18.0) (2024-04-23)


### Features

* improve remote component loading + add first skeleton loaders ([#226](https://github.com/onecx/onecx-portal-ui-libs/issues/226)) ([a8fb5c2](https://github.com/onecx/onecx-portal-ui-libs/commit/a8fb5c24dfe710058d763e87b1f12cd6478aecaa))


### Bug Fixes

* export angular auth service ([#227](https://github.com/onecx/onecx-portal-ui-libs/issues/227)) ([9c1c97b](https://github.com/onecx/onecx-portal-ui-libs/commit/9c1c97b32f93258be7889388484f734d7bc8b2b2))

## [4.17.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.17.0...v4.17.1) (2024-04-19)


### Bug Fixes

* add new interface to help loading permissions correctly when navigating to another app ([#225](https://github.com/onecx/onecx-portal-ui-libs/issues/225)) ([92ec90d](https://github.com/onecx/onecx-portal-ui-libs/commit/92ec90d7df12c2b4caf6b3ed904e1420b391d2c8))

## [4.17.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.16.0...v4.17.0) (2024-04-17)


### Features

* path utils to return location with deploymentPath and applicationPath ([#223](https://github.com/onecx/onecx-portal-ui-libs/issues/223)) ([0e1a052](https://github.com/onecx/onecx-portal-ui-libs/commit/0e1a0523645cc87029602c394b6425a970ab48ac))

## [4.16.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.7...v4.16.0) (2024-04-16)


### Features

* add angular auth lib and add config key to angular-integration-interface ([#222](https://github.com/onecx/onecx-portal-ui-libs/issues/222)) ([d2fbb13](https://github.com/onecx/onecx-portal-ui-libs/commit/d2fbb13a0a3ea8977ca520e9aacd120799f74c51))

## [4.15.7](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.6...v4.15.7) (2024-04-15)


### Bug Fixes

* loading permissions correctly when navigating to another app ([#221](https://github.com/onecx/onecx-portal-ui-libs/issues/221)) ([48c2748](https://github.com/onecx/onecx-portal-ui-libs/commit/48c27480cb77c1e1b0fb9d0959eb135cf9ef2703))

## [4.15.6](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.5...v4.15.6) (2024-04-12)


### Bug Fixes

* define other variable for appState.globalLoading ([#220](https://github.com/onecx/onecx-portal-ui-libs/issues/220)) ([4ade83b](https://github.com/onecx/onecx-portal-ui-libs/commit/4ade83bd889e18440a84b89fe68fab8e8a2a6515))

## [4.15.5](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.4...v4.15.5) (2024-04-12)


### Bug Fixes

* globalLoading as observable ([#219](https://github.com/onecx/onecx-portal-ui-libs/issues/219)) ([02aa501](https://github.com/onecx/onecx-portal-ui-libs/commit/02aa501c1975996330352a65e13f5f808844d8a5))

## [4.15.4](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.3...v4.15.4) (2024-04-12)


### Bug Fixes

* hide app when globalLoading is true to avoid unwanted behavior when switching apps ([#218](https://github.com/onecx/onecx-portal-ui-libs/issues/218)) ([14d6e01](https://github.com/onecx/onecx-portal-ui-libs/commit/14d6e0101f0f12ce2d5f3f743f67fca89dfa93fd))

## [4.15.3](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.2...v4.15.3) (2024-04-12)


### Bug Fixes

* no permission flickering ([#217](https://github.com/onecx/onecx-portal-ui-libs/issues/217)) ([972cc68](https://github.com/onecx/onecx-portal-ui-libs/commit/972cc6834ce1e5962c76db9fc1d047e4a19310f6))

## [4.15.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.1...v4.15.2) (2024-04-11)


### Bug Fixes

* improve permission cache, use of ocxSrc, fix overflow of user avatar menu ([#215](https://github.com/onecx/onecx-portal-ui-libs/issues/215)) ([689838b](https://github.com/onecx/onecx-portal-ui-libs/commit/689838bfc45a81c224ac240e347f6aef0d27f815))

## [4.15.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.15.0...v4.15.1) (2024-04-11)


### Bug Fixes

* add double brackets to avoid word-splitting ([#211](https://github.com/onecx/onecx-portal-ui-libs/issues/211)) ([8d86e0c](https://github.com/onecx/onecx-portal-ui-libs/commit/8d86e0c1034f6fa227d110b3c4feddc27927a7a2))
* pass the correct argument to the release shell script ([#212](https://github.com/onecx/onecx-portal-ui-libs/issues/212)) ([071a778](https://github.com/onecx/onecx-portal-ui-libs/commit/071a778919702c81a453abc3b025454d135abc39))


### Chores

* export the VERSION that it gets recognized ([#214](https://github.com/onecx/onecx-portal-ui-libs/issues/214)) ([462544c](https://github.com/onecx/onecx-portal-ui-libs/commit/462544c3982be985a6afb1c10290e879b798f4fe))
* update release-script.sh ([d0b63e0](https://github.com/onecx/onecx-portal-ui-libs/commit/d0b63e014304b4815bf15a1344da0cb7d6fb720d))

## [4.15.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.14.3...v4.15.0) (2024-04-10)


### Features

* harnesses enchancements for testability ([#200](https://github.com/onecx/onecx-portal-ui-libs/issues/200)) ([bd51266](https://github.com/onecx/onecx-portal-ui-libs/commit/bd5126606753f8250786de6cc9ac2d5a1dbf474e))


### Bug Fixes

* fix for the pipeline release ([#210](https://github.com/onecx/onecx-portal-ui-libs/issues/210)) ([e982f61](https://github.com/onecx/onecx-portal-ui-libs/commit/e982f6188f51f353c964ff817395ddff4a2b2b94))

## [4.13.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.13.1...v4.13.2) (2024-04-02)


### Bug Fixes

* ocx-time-ago-pipe ([#191](https://github.com/onecx/onecx-portal-ui-libs/issues/191)) ([27efc2f](https://github.com/onecx/onecx-portal-ui-libs/commit/27efc2fdb3cfeec079e73c32521ae12b5f9c0b7b))

## [4.13.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.13.0...v4.13.1) (2024-03-28)


### Bug Fixes

* update dependencies for semantic release ([#190](https://github.com/onecx/onecx-portal-ui-libs/issues/190)) ([6129eb9](https://github.com/onecx/onecx-portal-ui-libs/commit/6129eb905acf2e513747e7c5f9bf0d9a223e9df6))
* update release.config.js ([59c1b41](https://github.com/onecx/onecx-portal-ui-libs/commit/59c1b41aaea64f3f42c6931fd083ecd38f4f6d58))


### Chores

* **release:** -v4.13.0 [skip ci] ([ccec05e](https://github.com/onecx/onecx-portal-ui-libs/commit/ccec05e1386c58d8d23414573fd951e83213f1d6)), closes [#189](https://github.com/onecx/onecx-portal-ui-libs/issues/189) [#188](https://github.com/onecx/onecx-portal-ui-libs/issues/188) [#190](https://github.com/onecx/onecx-portal-ui-libs/issues/190)

## [4.13.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.12.1...v4.13.0) (2024-03-27)


### Features

* add src directive ocxSrc ([#189](https://github.com/onecx/onecx-portal-ui-libs/issues/189)) ([8b19070](https://github.com/onecx/onecx-portal-ui-libs/commit/8b19070dda3e8bed83bfa1e9821fdefcd2ba8c70))


### Bug Fixes

* cleanup release config ([#188](https://github.com/onecx/onecx-portal-ui-libs/issues/188)) ([56c9a86](https://github.com/onecx/onecx-portal-ui-libs/commit/56c9a866bb2e59fd03cae4a084dbe2f0150c4117))
* update dependencies for semantic release ([#190](https://github.com/onecx/onecx-portal-ui-libs/issues/190)) ([6129eb9](https://github.com/onecx/onecx-portal-ui-libs/commit/6129eb905acf2e513747e7c5f9bf0d9a223e9df6))
* update release.config.js ([59c1b41](https://github.com/onecx/onecx-portal-ui-libs/commit/59c1b41aaea64f3f42c6931fd083ecd38f4f6d58))

## [4.12.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.12.0...v4.12.1) (2024-03-26)


### Bug Fixes

* BreadcrumbModule added to AngularAccelerator primeng module ([#187](https://github.com/onecx/onecx-portal-ui-libs/issues/187)) ([c7b2cf8](https://github.com/onecx/onecx-portal-ui-libs/commit/c7b2cf806cfe8cb40827d71bb5e425c2d2c70bf4))

## [4.12.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.11.0...v4.12.0) (2024-03-21)


### Features

* add ability to dynamically hide/disable action buttons ([#169](https://github.com/onecx/onecx-portal-ui-libs/issues/169)) ([bc30475](https://github.com/onecx/onecx-portal-ui-libs/commit/bc30475e201416f35ad3e44481f9d7fafb3f6d26))
* angular accelerator init ([#165](https://github.com/onecx/onecx-portal-ui-libs/issues/165)) ([3388e3f](https://github.com/onecx/onecx-portal-ui-libs/commit/3388e3fa30ac7d1b81fe5775891c32d506f58f66))
* angular integration interface init ([#178](https://github.com/onecx/onecx-portal-ui-libs/issues/178)) ([e5aac96](https://github.com/onecx/onecx-portal-ui-libs/commit/e5aac96896233efd3e1487374caaa6cafe1e4f3a))
* raise github actions version ([#175](https://github.com/onecx/onecx-portal-ui-libs/issues/175)) ([3f42d93](https://github.com/onecx/onecx-portal-ui-libs/commit/3f42d931badfb584a56f199843f3f39bab834eab))


### Bug Fixes

* adapt the release config to see the whole ([#180](https://github.com/onecx/onecx-portal-ui-libs/issues/180)) ([cd56c3d](https://github.com/onecx/onecx-portal-ui-libs/commit/cd56c3d0798fb8765b4c88d3217f423d560b30e3))
* added breakpoint directive to angular-accelerator ([#177](https://github.com/onecx/onecx-portal-ui-libs/issues/177)) ([824b5e3](https://github.com/onecx/onecx-portal-ui-libs/commit/824b5e34ad06814cd330a31f7e589970f2abc16a))
* fixed remote component interface naming ([#174](https://github.com/onecx/onecx-portal-ui-libs/issues/174)) ([8722ff0](https://github.com/onecx/onecx-portal-ui-libs/commit/8722ff0f7768127fd26f81da02d2074612b4e599))

## [4.10.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.10.1...v4.10.2) (2024-03-08)


### Bug Fixes

* search config dialog ([#164](https://github.com/onecx/onecx-portal-ui-libs/issues/164)) ([395f289](https://github.com/onecx/onecx-portal-ui-libs/commit/395f289858324eb1525ba3eeb5b0ce7f085347a3))

## [4.10.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.10.0...v4.10.1) (2024-03-08)


### Bug Fixes

* viewModeChanged type change ([#163](https://github.com/onecx/onecx-portal-ui-libs/issues/163)) ([3aacb0c](https://github.com/onecx/onecx-portal-ui-libs/commit/3aacb0c63d857dedf3a5b495c9e4bea64b683116))

## [4.10.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.9.0...v4.10.0) (2024-03-08)


### Features

* basic search to simple search with aria labels improvements ([#146](https://github.com/onecx/onecx-portal-ui-libs/issues/146)) ([a3a009d](https://github.com/onecx/onecx-portal-ui-libs/commit/a3a009d744cd8fbe6203fdd99c7f85d4b8b826d6))
* search widget accessibility ([#149](https://github.com/onecx/onecx-portal-ui-libs/issues/149)) ([1ee49dd](https://github.com/onecx/onecx-portal-ui-libs/commit/1ee49ddeb0ef4c31ffd19b8d7f7074b51633a0a5))
* search-header component uses header input ([#157](https://github.com/onecx/onecx-portal-ui-libs/issues/157)) ([558c590](https://github.com/onecx/onecx-portal-ui-libs/commit/558c59068e2c2a105edb142e91269c429d124fc7))


### Bug Fixes

* add ngIf to columnGroupSelectionDropdown to show the label only if columnGroups are defined ([#158](https://github.com/onecx/onecx-portal-ui-libs/issues/158)) ([d8fbb39](https://github.com/onecx/onecx-portal-ui-libs/commit/d8fbb392c05ee69b3c3a68437af44eb42dbeae32))
* remove search config and add search config info ([#161](https://github.com/onecx/onecx-portal-ui-libs/issues/161)) ([d1db2ce](https://github.com/onecx/onecx-portal-ui-libs/commit/d1db2ce6845aa41ac483ce7db470f7e6fea8af04))

## [4.9.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.8.0...v4.9.0) (2024-02-28)


### Features

* column group floating label displayed ([#148](https://github.com/onecx/onecx-portal-ui-libs/issues/148)) ([70cf90e](https://github.com/onecx/onecx-portal-ui-libs/commit/70cf90ed8f906d640ea7280ec850a377b6b7f785))
* lifecycle component ([#153](https://github.com/onecx/onecx-portal-ui-libs/issues/153)) ([c9c8cdf](https://github.com/onecx/onecx-portal-ui-libs/commit/c9c8cdfbc2071d65e21d3f809d97355e1201e079))
* search header allows to provide subheader now ([#147](https://github.com/onecx/onecx-portal-ui-libs/issues/147)) ([d4bf6c5](https://github.com/onecx/onecx-portal-ui-libs/commit/d4bf6c5edb15f49f293290ddd2fdd4639e44fcd8))


### Bug Fixes

* adapt SearchConfig interface and use the type PrimeIcon for icons ([#152](https://github.com/onecx/onecx-portal-ui-libs/issues/152)) ([56e09ac](https://github.com/onecx/onecx-portal-ui-libs/commit/56e09acc4d312b9006da378817fa944f3f1eec59))


### Refactoring

* migrate icons in TS to PrimeIcons ([#151](https://github.com/onecx/onecx-portal-ui-libs/issues/151)) ([186fae8](https://github.com/onecx/onecx-portal-ui-libs/commit/186fae874a752f734b87c45d35a9c4c5c0e79bc2))

## [4.8.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.7.0...v4.8.0) (2024-02-26)


### Features

* allow dynamically switching diagram type ([#144](https://github.com/onecx/onecx-portal-ui-libs/issues/144)) ([ac0e2e0](https://github.com/onecx/onecx-portal-ui-libs/commit/ac0e2e051f7dee12e45561bfda1cebf642d0504c))
* save and edit search config component ([#139](https://github.com/onecx/onecx-portal-ui-libs/issues/139)) ([635339a](https://github.com/onecx/onecx-portal-ui-libs/commit/635339aae8dedfa96d6a77798de591ef4ae49829))


### Bug Fixes

* check length of occurences and ([#141](https://github.com/onecx/onecx-portal-ui-libs/issues/141)) ([782cb27](https://github.com/onecx/onecx-portal-ui-libs/commit/782cb27643a32c7fcf5f9e14a3a4876cae4972e5))
* current page should persist between layout changes ([#142](https://github.com/onecx/onecx-portal-ui-libs/issues/142)) ([e023add](https://github.com/onecx/onecx-portal-ui-libs/commit/e023adda69ae2a90cb4a5b82ba87fdb60eba0670))
* empty message allignment to amount of columns ([#140](https://github.com/onecx/onecx-portal-ui-libs/issues/140)) ([3459c67](https://github.com/onecx/onecx-portal-ui-libs/commit/3459c676903225d1356ee7116951f3e25c60feb1))
* removed conflicting style ([#137](https://github.com/onecx/onecx-portal-ui-libs/issues/137)) ([7ddcd17](https://github.com/onecx/onecx-portal-ui-libs/commit/7ddcd17c0e025708353d8a525bb07ac13500cb6d))

## [4.7.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.6.0...v4.7.0) (2024-02-21)


### Features

* add freeze action column functionality to table view ([#120](https://github.com/onecx/onecx-portal-ui-libs/issues/120)) ([6cecae9](https://github.com/onecx/onecx-portal-ui-libs/commit/6cecae961deb8ab2400cd45dda4fb3d6a3132bf1))


### Bug Fixes

* renaming filter quarams functions ([#136](https://github.com/onecx/onecx-portal-ui-libs/issues/136)) ([ac46f53](https://github.com/onecx/onecx-portal-ui-libs/commit/ac46f53133129ad09f4324fc104fa9351bc8a859))

## [4.6.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.5.1...v4.6.0) (2024-02-19)


### Features

* new function filterForOnlyQueryParamsChanged ([#133](https://github.com/onecx/onecx-portal-ui-libs/issues/133)) ([caa2993](https://github.com/onecx/onecx-portal-ui-libs/commit/caa299366e0fd3ddd4c9f25f7b502fb730f769a1))


### Bug Fixes

* correct functionname to provideAppStateServiceMock ([#132](https://github.com/onecx/onecx-portal-ui-libs/issues/132)) ([0c0b191](https://github.com/onecx/onecx-portal-ui-libs/commit/0c0b19112b4279332b6fc85ce552ea6c7a8def5d))

## [4.5.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.5.0...v4.5.1) (2024-02-16)


### Bug Fixes

* loading issue where apps are hanging sometimes ([#131](https://github.com/onecx/onecx-portal-ui-libs/issues/131)) ([b2dee83](https://github.com/onecx/onecx-portal-ui-libs/commit/b2dee83cb566c6747a6efcb6cfaad41a21ba9ff6))
* mock does not necessarily need TranslationModule to be provided ([#119](https://github.com/onecx/onecx-portal-ui-libs/issues/119)) ([a152ece](https://github.com/onecx/onecx-portal-ui-libs/commit/a152ecef209b9d7f073491581d1ee6a225618bf3))

## [4.5.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.4.0...v4.5.0) (2024-02-07)


### Features

* mock for message service ([#118](https://github.com/onecx/onecx-portal-ui-libs/issues/118)) ([c426ee2](https://github.com/onecx/onecx-portal-ui-libs/commit/c426ee223fb3869721c6637fa7a67e2cac4709f6))

## [4.4.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.3.0...v4.4.0) (2024-02-06)


### Features

* add app-state-service mock ([#114](https://github.com/onecx/onecx-portal-ui-libs/issues/114)) ([b314e81](https://github.com/onecx/onecx-portal-ui-libs/commit/b314e81ac521dd19e2e9c2f0543d90d62eacc892))
* allow specifying icons for header objectDetails ([#101](https://github.com/onecx/onecx-portal-ui-libs/issues/101)) ([287d873](https://github.com/onecx/onecx-portal-ui-libs/commit/287d8730dc10017e272f1aa133da84846b613d32))
* dialog service improvements ([#106](https://github.com/onecx/onecx-portal-ui-libs/issues/106)) ([301273a](https://github.com/onecx/onecx-portal-ui-libs/commit/301273a4fe2934b6ca076e296a47a24ce9c082c1))
* overflow action buttons can be disabled ([#95](https://github.com/onecx/onecx-portal-ui-libs/issues/95)) ([6194335](https://github.com/onecx/onecx-portal-ui-libs/commit/61943353b85d8a7fd8b2df85209bc77c3c339313))
* table row selection ([#82](https://github.com/onecx/onecx-portal-ui-libs/issues/82)) ([#107](https://github.com/onecx/onecx-portal-ui-libs/issues/107)) ([8b14bf7](https://github.com/onecx/onecx-portal-ui-libs/commit/8b14bf79f18860e84d9ad100635715bfbcba715b))


### Bug Fixes

* export app-state-service mock ([#115](https://github.com/onecx/onecx-portal-ui-libs/issues/115)) ([60778c0](https://github.com/onecx/onecx-portal-ui-libs/commit/60778c0bd57b744e806a7e845fc2862c7512a3cd))


### Chores

* **deps-dev:** bump jest-environment-jsdom from 29.5.0 to 29.7.0 ([#102](https://github.com/onecx/onecx-portal-ui-libs/issues/102)) ([ee60735](https://github.com/onecx/onecx-portal-ui-libs/commit/ee60735875c5748cd85c11fc866e8588c47577df))
* **deps-dev:** bump nx-release from 3.1.6 to 3.3.0 ([#105](https://github.com/onecx/onecx-portal-ui-libs/issues/105)) ([6089325](https://github.com/onecx/onecx-portal-ui-libs/commit/608932539771f3346919d09a0fdb0d4e07c37faa))
* **deps-dev:** bump ts-jest from 29.1.1 to 29.1.2 ([#88](https://github.com/onecx/onecx-portal-ui-libs/issues/88)) ([8f4ad86](https://github.com/onecx/onecx-portal-ui-libs/commit/8f4ad868d3c180d0e0dc40362f6d29a6f24e92f8))
* **deps-dev:** bump ts-node from 10.9.1 to 10.9.2 ([#103](https://github.com/onecx/onecx-portal-ui-libs/issues/103)) ([9e43120](https://github.com/onecx/onecx-portal-ui-libs/commit/9e43120d9e93423e5af7c06ceccb28b8512ab142))


### Refactoring

* remove unused getters and broken conditional ([#79](https://github.com/onecx/onecx-portal-ui-libs/issues/79)) ([#113](https://github.com/onecx/onecx-portal-ui-libs/issues/113)) ([ee32517](https://github.com/onecx/onecx-portal-ui-libs/commit/ee325174ee60a6f853ddb90dfce5db1b55152d53))

## [4.3.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.2.0...v4.3.0) (2024-02-02)


### Features

* add emitEvents Input ([#98](https://github.com/onecx/onecx-portal-ui-libs/issues/98)) ([d73806c](https://github.com/onecx/onecx-portal-ui-libs/commit/d73806c6636286c96eb3edcea359e7b28ae91a9c))
* adding CachingTranslateLoader ([#96](https://github.com/onecx/onecx-portal-ui-libs/issues/96)) ([52fc2c6](https://github.com/onecx/onecx-portal-ui-libs/commit/52fc2c6278f07a3cd760952e0eee247434b76106))


### Bug Fixes

* P002271-6620 export function if columns empty then just return ([#100](https://github.com/onecx/onecx-portal-ui-libs/issues/100)) ([14e7abe](https://github.com/onecx/onecx-portal-ui-libs/commit/14e7abeeb22b466650efe2f89c3f09d353691d27))

## [4.2.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.1.2...v4.2.0) (2024-02-01)


### Features

* one two button dialog ([#81](https://github.com/onecx/onecx-portal-ui-libs/issues/81)) ([aeef8b0](https://github.com/onecx/onecx-portal-ui-libs/commit/aeef8b0a2430f5922dc34d53e58fe5062131f529))
* P002271-6620-export-function ([#92](https://github.com/onecx/onecx-portal-ui-libs/issues/92)) ([3c2c766](https://github.com/onecx/onecx-portal-ui-libs/commit/3c2c76696f4356de087915539330e4e0c06a6435))

## [4.1.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.1.1...v4.1.2) (2024-01-29)


### Bug Fixes

* initializeModuleGuard fix and delete timer warnings ([#91](https://github.com/onecx/onecx-portal-ui-libs/issues/91)) ([a1dfa9f](https://github.com/onecx/onecx-portal-ui-libs/commit/a1dfa9fbf15048b7b735aeb41cf5962287c9ba14))

## [4.1.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.1.0...v4.1.1) (2024-01-29)


### Bug Fixes

* performance, add timers, minor fixes ([#90](https://github.com/onecx/onecx-portal-ui-libs/issues/90)) ([b4e05cf](https://github.com/onecx/onecx-portal-ui-libs/commit/b4e05cf1432c4675a31348e9c1dff6e0c7a9d7e3))

## [4.1.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.0.2...v4.1.0) (2024-01-26)


### Features

* diagram type bar ([#69](https://github.com/onecx/onecx-portal-ui-libs/issues/69)) ([bb9c6fd](https://github.com/onecx/onecx-portal-ui-libs/commit/bb9c6fd969c5c870a9f38b91b2856c8cbad455c3))
* Widgets: Show total number of results and select ALL ([#72](https://github.com/onecx/onecx-portal-ui-libs/issues/72)) ([0bec6a9](https://github.com/onecx/onecx-portal-ui-libs/commit/0bec6a96e73dc52dea2e460ebe80909cfad4c063))


### Bug Fixes

* createTranslateLoader, encodeParam, update-guide ([#89](https://github.com/onecx/onecx-portal-ui-libs/issues/89)) ([2662e77](https://github.com/onecx/onecx-portal-ui-libs/commit/2662e773b83e9474cc6d9c86da4d9d6c0d31089e))


### Chores

* **deps-dev:** bump @storybook/addon-essentials from 7.6.5 to 7.6.10 ([#73](https://github.com/onecx/onecx-portal-ui-libs/issues/73)) ([d3f4b02](https://github.com/onecx/onecx-portal-ui-libs/commit/d3f4b027847622cf2a4875c6581f56fb3d747eba))


### Refactoring

* **a11y:** add title & ariaLabel attributes to buttons in search… ([#78](https://github.com/onecx/onecx-portal-ui-libs/issues/78)) ([d511c4f](https://github.com/onecx/onecx-portal-ui-libs/commit/d511c4f39cb121706199c465bc719186b040afc5))
* rename incorrectly named files ([#83](https://github.com/onecx/onecx-portal-ui-libs/issues/83)) ([62d521e](https://github.com/onecx/onecx-portal-ui-libs/commit/62d521ea66cde53c361863485935c0da7fa74101))

## [4.0.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.0.1...v4.0.2) (2024-01-22)


### Bug Fixes

* update version of accelerator and integration-interface ([#77](https://github.com/onecx/onecx-portal-ui-libs/issues/77)) ([55ba465](https://github.com/onecx/onecx-portal-ui-libs/commit/55ba465f6af492ba51a4eed2f029c0ed719121cf))

## [4.0.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v4.0.0...v4.0.1) (2024-01-22)


### Bug Fixes

* update portal-integration-angular version in peer dependencies of keycloak-auth  ([#76](https://github.com/onecx/onecx-portal-ui-libs/issues/76)) ([9ca372a](https://github.com/onecx/onecx-portal-ui-libs/commit/9ca372a50ac5b992d4cc0e1349e4ba9c9480cff4))

## [4.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.9.0...v4.0.0) (2024-01-19)


### ⚠ BREAKING CHANGES

* allow multiple instances of portal-integration-angular (#75)

### Features

* allow multiple instances of portal-integration-angular ([#75](https://github.com/onecx/onecx-portal-ui-libs/issues/75)) ([41c46ee](https://github.com/onecx/onecx-portal-ui-libs/commit/41c46ee389b455869ceb85df112852ed9cb33f50)), closes [#24](https://github.com/onecx/onecx-portal-ui-libs/issues/24)


### Refactoring

* **test:** ocx-content & ocx-content-container test harnesses ([#71](https://github.com/onecx/onecx-portal-ui-libs/issues/71)) ([4ab7931](https://github.com/onecx/onecx-portal-ui-libs/commit/4ab79311a2a42713db605de1dac2e471a87a1358))

## [3.9.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.8.1...v3.9.0) (2024-01-17)


### Features

* P002271-6511 add guard ([#64](https://github.com/onecx/onecx-portal-ui-libs/issues/64)) ([249024b](https://github.com/onecx/onecx-portal-ui-libs/commit/249024b4092f9988fda2e4cbb875c58c13b8d349))


### Bug Fixes

* adaption of registerLocaleData due to ts-jest bug and removal of uncorrect include in tsconfig.spec.json ([#65](https://github.com/onecx/onecx-portal-ui-libs/issues/65)) ([f633f45](https://github.com/onecx/onecx-portal-ui-libs/commit/f633f456f4bfbfa61939c9e6821d1012f55cd20f))

## [3.8.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.8.0...v3.8.1) (2024-01-10)


### Bug Fixes

* ocx-content-container - improve padding + allow specifying breakpoint ([#63](https://github.com/onecx/onecx-portal-ui-libs/issues/63)) ([ddef75b](https://github.com/onecx/onecx-portal-ui-libs/commit/ddef75b0734b5dcadfffe1c7157ad0c960e3f2c8))

## [3.8.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.7.1...v3.8.0) (2024-01-09)


### Features

* implement ocx-content + ocx-content-container and re-enable Storybook ([#52](https://github.com/onecx/onecx-portal-ui-libs/issues/52)) ([5c7a934](https://github.com/onecx/onecx-portal-ui-libs/commit/5c7a93409e68ea4a3faa2b7e0245e3bad93e10de))
* move injection tokens to separate file ([#60](https://github.com/onecx/onecx-portal-ui-libs/issues/60)) ([7b0ac81](https://github.com/onecx/onecx-portal-ui-libs/commit/7b0ac81402b37024adef0b54b9aa29cdf1810abf))

## [3.7.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.7.0...v3.7.1) (2023-12-25)


### Bug Fixes

* remove ahm..rs api prefix ([f168ec5](https://github.com/onecx/onecx-portal-ui-libs/commit/f168ec59389482f99ef541c5f38889613819808e))

## [3.6.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.5.2...v3.6.0) (2023-12-07)

### Bug Fixes


## [3.5.2](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.5.1...v3.5.2) (2023-12-05)


### Bug Fixes

* diagram color range fix ([487f671](https://github.com/onecx/onecx-portal-ui-libs/commit/487f67180cfa473b8d554cd7149d7b90967db79d))
* theme logo ([e8ebc0e](https://github.com/onecx/onecx-portal-ui-libs/commit/e8ebc0ebcd69364a9e000929f32380573858f7b3))

## [3.5.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.5.0...v3.5.1) (2023-11-21)


### Bug Fixes

* downgrade msw to version 1.3.2 ([#18](https://github.com/onecx/onecx-portal-ui-libs/issues/18)) ([15e8538](https://github.com/onecx/onecx-portal-ui-libs/commit/15e853823c37911b173c04a6c69c40213ae0a8b1))

## [3.5.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.4.0...v3.5.0) (2023-11-21)


### Features

* set msw version to 2.0.0 ([#17](https://github.com/onecx/onecx-portal-ui-libs/issues/17)) ([cfbd0bd](https://github.com/onecx/onecx-portal-ui-libs/commit/cfbd0bdbf263410e58ed4720d3efb963ee7773d5))

## [3.4.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.3.0...v3.4.0) (2023-11-21)


### Features

* remove canvas, add msw ([#16](https://github.com/onecx/onecx-portal-ui-libs/issues/16)) ([3d1fd40](https://github.com/onecx/onecx-portal-ui-libs/commit/3d1fd40e301ca420292b7d06d3c03c1cd417daac))

## [3.3.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.2.0...v3.3.0) (2023-11-20)


### Features

* basic diagram component ([#10](https://github.com/onecx/onecx-portal-ui-libs/issues/10)) ([9896d5f](https://github.com/onecx/onecx-portal-ui-libs/commit/9896d5f95ab04250f01289918e0e703746c3b0c5))


### Bug Fixes

* add publishConfig ([#15](https://github.com/onecx/onecx-portal-ui-libs/issues/15)) ([10df810](https://github.com/onecx/onecx-portal-ui-libs/commit/10df8107563d4d70fbe6f651a44e57c26922bf1c))
* add release in targets for libs ([#14](https://github.com/onecx/onecx-portal-ui-libs/issues/14)) ([c99e568](https://github.com/onecx/onecx-portal-ui-libs/commit/c99e56899643345af039ccfb81f273d969f232c9))

## [3.2.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.1.1...v3.2.0) (2023-11-16)


### Features

* distributed state in AppStateService ([#12](https://github.com/onecx/onecx-portal-ui-libs/issues/12)) ([5d14a49](https://github.com/onecx/onecx-portal-ui-libs/commit/5d14a492aa7abf191d3641064e7e1ae62121645c))
* distributed state in theme service ([#13](https://github.com/onecx/onecx-portal-ui-libs/issues/13)) ([6c75518](https://github.com/onecx/onecx-portal-ui-libs/commit/6c75518eea70f2a08b9a4e69092413954cdc62d8))
* init accelerator lib and topic to share states ([#11](https://github.com/onecx/onecx-portal-ui-libs/issues/11)) ([b79d1a4](https://github.com/onecx/onecx-portal-ui-libs/commit/b79d1a46305ad9da87d0e0f213630ebdde295860))
* primeng accept minor and patch releases ([7d0dca3](https://github.com/onecx/onecx-portal-ui-libs/commit/7d0dca33ada7f0fd416dee0b804e93201e7d43fc))
* trigger search on enter ([c476f48](https://github.com/onecx/onecx-portal-ui-libs/commit/c476f48c78d4751885f231076712cb14f813bf3f))

## [3.1.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.1.0...v3.1.1) (2023-11-08)


### Bug Fixes

* add menu button tooltip ([044b7b7](https://github.com/onecx/onecx-portal-ui-libs/commit/044b7b7064d4cc7968a8ffd114b5d4bb9b1c4f36))
* add missing imports to tests ([152eb96](https://github.com/onecx/onecx-portal-ui-libs/commit/152eb964f732c66602df957df640e13a52284a85))
* export TranslateCombinedLoader ([5aeac59](https://github.com/onecx/onecx-portal-ui-libs/commit/5aeac59226e398af15a98e6fd3d77444b25bfaa5))

## [3.1.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.0.1...v3.1.0) (2023-11-08)


### Features

* added onDestroy to unsubscribe from services ([60ee997](https://github.com/onecx/onecx-portal-ui-libs/commit/60ee997655ae39312cf00210b4f245c34d342eb4))
* added package-lock ([b7d0210](https://github.com/onecx/onecx-portal-ui-libs/commit/b7d0210bb60c69e1a1460708fb86fca007382589))
* Added trigger for PRs ([e3523eb](https://github.com/onecx/onecx-portal-ui-libs/commit/e3523ebbc76bda54f42e3eca66cc6ad5c6a6e552))
* removed !main ([96fc6cf](https://github.com/onecx/onecx-portal-ui-libs/commit/96fc6cf4f842f74826f703f59eff4ed2fc90793e))
* trigger pipeline ([4dcbaa2](https://github.com/onecx/onecx-portal-ui-libs/commit/4dcbaa2906f8cbd81438b389f0613077e443d7f3))


### Bug Fixes

* add dep to top level ([6dfb07e](https://github.com/onecx/onecx-portal-ui-libs/commit/6dfb07eb42528edf1237bcd71c301dc87ac8ab4a))
* correct dates in tests ([acc56e8](https://github.com/onecx/onecx-portal-ui-libs/commit/acc56e8622b4c601213418611df7def7b786d69b))
* correct sorting of numbers in list grid ([50ab81d](https://github.com/onecx/onecx-portal-ui-libs/commit/50ab81d99d87d0e03259079747bae50217abfc95))
* remove flattenItems in list-grid, export resolveFieldData ([6e4e010](https://github.com/onecx/onecx-portal-ui-libs/commit/6e4e01035340ef04317824909507a95a7e930bfe))

## [3.0.1](https://github.com/onecx/onecx-portal-ui-libs/compare/v3.0.0...v3.0.1) (2023-10-26)


### Bug Fixes

* add missing styles in portal-layout-styles library ([c7507b0](https://github.com/onecx/onecx-portal-ui-libs/commit/c7507b05571aa06385eea0606dbf196e0e37a859))

## [3.0.0](https://github.com/onecx/onecx-portal-ui-libs/compare/v2.999.999...v3.0.0) (2023-10-25)


### ⚠ BREAKING CHANGES

* make keycloak-auth public

### Features

* make keycloak-auth public ([21333c6](https://github.com/onecx/onecx-portal-ui-libs/commit/21333c6e6578cec6750b86738527bd2e20f987a5))
