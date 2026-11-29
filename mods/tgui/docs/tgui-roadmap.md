# Роадмап портирования IC-интерфейсов на TGUI (вне NTOS)

Документ для отслеживания прогресса переноса самых массовых и востребованных в раунде IC-интерфейсов с **NanoUI** и **HTML (`show_browser()` / `/datum/browser`)** на **TGUI**.

> Приоритет этапов сформирован по фактической распространённости объектов на основной карте [`maps/sierra/z1-z4_sierra.dmm`](../../../maps/sierra/z1-z4_sierra.dmm) и частоте использования предметов/консолей игроками в раунде.
> Памятка по реализации в SierraBay12: фронтенд размещается в [`mods/tgui/frontend/packages/tgui/interfaces/`](../frontend/packages/tgui/interfaces), модульные DM-оверрайды — в `mods/_master_files/...` с подключением в [`mods/tgui/_tgui_includes.dm`](../_tgui_includes.dm).

---

## Сводка прогресса

| Этап | Описание | Выполнено | Всего |
| :--- | :--- | :---: | :---: |
| База (уже готово) | Первые 20 окон + 4 модалки ввода | 24 | 24 |
| **Этап 1** | Массовые персональные и общестанционные интерфейсы | 9 | 9 |
| **Этап 2** | Шлюзы, стыковка, шаттлы и управление кораблём | 0 | 10 |
| **Этап 3** | Медицина, химия и вирусология | 0 | 10 |
| **Этап 4** | Инженерия, энергетика и атмос | 0 | 14 |
| **Этап 5** | Наука (R&D), производство, ботаника, СБ и сервис | 0 | 14 |
| **Этап 6** | Экипировка, роли, синтетики, инструменты и антаги | 0 | 15 |
| **Техдолг** | Доработка оставшихся веток в уже портированных типах | 0 | 3 |

---

## Уже портировано (24)

- **Машины и устройства (18):** `AirAlarm`, `FireAlarm`, `Apc`, `Smes`, `ShieldGenerator`, `PortablePump`, `Intercom`, `Atm`, `GuestPassTerminal`, `Vending`, `Smartfridge`, `ChemDispenser`, `ComputerVendor`, `DisposalUnit`, `Photocopier`, `Fax`, `Jukebox`, `MusicWriter`.
- **Клиентские окна и модалки (6):** `Orbit`, `Credits`, `AlertModal`, `ListInputModal`, `NumberInputModal`, `TextInputModal`.

---

## Этап 1. Массовые персональные и общестанционные интерфейсы

Интерфейсы, с которыми сталкивается почти каждый игрок независимо от роли.

- [x] **Портативное радио / гарнитуры / борг-радио** (`Radio`)
  - Тип: `/obj/item/device/radio` (+ `borg`, `exosuit`)
  - Текущий UI: NanoUI (`radio_basic.tmpl`) — [`code/game/objects/items/devices/radio/radio.dm`](../../../code/game/objects/items/devices/radio/radio.dm)
  - Охват: есть у каждого игрока со старта раунда
- [x] **Дыхательные баллоны (Internals)** (`Tank`)
  - Тип: `/obj/item/tank`
  - Текущий UI: NanoUI (`tanks.tmpl`) — [`code/game/objects/items/weapons/tanks/tanks.dm`](../../../code/game/objects/items/weapons/tanks/tanks.dm)
  - Охват: в каждом наборе выживания и скафандре
- [x] **Панель проводов (`Wires`)**
  - Тип: `/datum/wires` (+ учёт дальтонизма)
  - Текущий UI: HTML (`datum/browser`) — [`code/datums/wires/wires.dm`](../../../code/datums/wires/wires.dm), [`mods/character_traits/code/colorblindwires.dm`](../../../mods/character_traits/code/colorblindwires.dm)
  - Охват: шлюзы, APC, вендинги, интеркомы, камеры и т.д.
- [x] **Шкафчики скафандров (`SuitStorageUnit`)**
  - Тип: `/obj/machinery/suit_storage_unit`
  - Текущий UI: NanoUI (`suit_storage_unit.tmpl`) — [`code/game/machinery/suit_storage.dm`](../../../code/game/machinery/suit_storage.dm)
  - На карте `z1-z4_sierra.dmm`: **31**
- [x] **Циклер скафандров (`SuitCycler`)**
  - Тип: `/obj/machinery/suit_cycler`
  - Текущий UI: HTML (`datum/browser`) — [`code/game/machinery/suit_cycler.dm`](../../../code/game/machinery/suit_cycler.dm)
  - На карте `z1-z4_sierra.dmm`: **10**
- [x] **Раздатчик униформы (`UniformVendor`)**
  - Тип: `/obj/machinery/uniform_vendor`
  - Текущий UI: HTML (`datum/browser`) — [`maps/sierra/machinery/uniform_vendor.dm`](../../../maps/sierra/machinery/uniform_vendor.dm)
  - На карте `z1-z4_sierra.dmm`: **5** (массово используется в начале смены)
- [x] **Ньюскастер (`Newscaster`)**
  - Тип: `/obj/machinery/newscaster`
  - Текущий UI: HTML (`datum/browser` + `show_browser`) — [`code/game/machinery/newscaster.dm`](../../../code/game/machinery/newscaster.dm)
  - На карте `z1-z4_sierra.dmm`: **62**
- [x] **Консоль запросов (`RequestsConsole`)**
  - Тип: `/obj/machinery/requests_console`
  - Текущий UI: NanoUI (`request_console.tmpl`) — [`code/game/machinery/requests_console.dm`](../../../code/game/machinery/requests_console.dm)
  - На карте `z1-z4_sierra.dmm`: **12**
- [x] **Зеркала и смена внешности (`AppearanceChanger`)**
  - Тип: `/datum/nano_module/program/appearance_changer` ([`wall_mirror.dm`](../../../code/game/objects/items/weapons/storage/wall_mirror.dm))
  - Текущий UI: NanoUI (`appearance_changer.tmpl`) — [`code/modules/nano/modules/human_appearance.dm`](../../../code/modules/nano/modules/human_appearance.dm)

---

## Этап 2. Шлюзы, стыковка, шаттлы и управление кораблём

Критичные навигационные и шлюзовые интерфейсы (на карте только `embedded_controller` — **83** штуки).

- [ ] **Простой контроллер шлюза (`AirlockControllerSimple`)**
  - Тип: `/obj/machinery/embedded_controller/radio/airlock/airlock_controller`, `access_controller`
  - Текущий UI: NanoUI (`simple_airlock_console.tmpl`, `door_access_console.tmpl`) — [`code/game/machinery/embedded_controller/airlock_controllers.dm`](../../../code/game/machinery/embedded_controller/airlock_controllers.dm)
- [ ] **Продвинутый контроллер шлюза (`AirlockControllerAdvanced`)**
  - Тип: `/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller`
  - Текущий UI: NanoUI (`advanced_airlock_console.tmpl`) — [`code/game/machinery/embedded_controller/airlock_controllers.dm`](../../../code/game/machinery/embedded_controller/airlock_controllers.dm)
- [ ] **Стыковочные шлюзы и капсулы (`DockingConsole` / `TinCan`)**
  - Тип: `docking_port`, `docking_port_multi`, `simple_docking_controller`, `tin_can`, `escape_pod`, `escape_pod_berth`
  - Текущий UI: NanoUI (`docking_airlock_console.tmpl`, `multi_docking_console.tmpl`, `simple_docking_console.tmpl`, `tin_can.tmpl`, `escape_pod_console.tmpl`, `escape_pod_berth_console.tmpl`)
  - Файлы: [`airlock_docking_controller.dm`](../../../code/game/machinery/embedded_controller/airlock_docking_controller.dm), [`airlock_docking_controller_multi.dm`](../../../code/game/machinery/embedded_controller/airlock_docking_controller_multi.dm), [`simple_docking_controller.dm`](../../../code/game/machinery/embedded_controller/simple_docking_controller.dm), [`tin_can.dm`](../../../code/game/machinery/embedded_controller/tin_can.dm), [`escape_pods.dm`](../../../code/modules/shuttles/escape_pods.dm)
- [ ] **Электроника шлюзов (`AirlockElectronics`)**
  - Тип: `/obj/item/airlock_electronics` (+ `brace`)
  - Текущий UI: NanoUI (`airlock_electronics.tmpl`) — [`code/game/machinery/doors/airlock_electronics.dm`](../../../code/game/machinery/doors/airlock_electronics.dm)
- [ ] **Контроль шлюзов для ИИ (`AiAirlock` / `DoorControl`)**
  - Тип: `/obj/machinery/door/airlock`
  - Текущий UI: NanoUI (`door_control.tmpl`) — [`code/game/machinery/doors/airlock.dm`](../../../code/game/machinery/doors/airlock.dm)
- [ ] **Консоли шаттлов (`ShuttleControl`)**
  - Тип: `/obj/machinery/computer/shuttle_control` (+ `multi`, `emergency`, `explore`, лифты)
  - Текущий UI: NanoUI (`shuttle_control_console*.tmpl`, `escape_shuttle_control_console.tmpl`) — [`shuttle_console.dm`](../../../code/modules/shuttles/shuttle_console.dm), [`shuttle_console_multi.dm`](../../../code/modules/shuttles/shuttle_console_multi.dm), [`shuttle_emergency.dm`](../../../code/modules/shuttles/shuttle_emergency.dm), [`shuttle.dm`](../../../code/modules/overmap/ships/computers/shuttle.dm)
  - На карте `z1-z4_sierra.dmm`: **9**
- [ ] **Штурвал корабля (`HelmControl`)**
  - Тип: `/obj/machinery/computer/ship/helm`
  - Текущий UI: NanoUI (`helm.tmpl`) — [`code/modules/overmap/ships/computers/helm.dm`](../../../code/modules/overmap/ships/computers/helm.dm)
  - На карте `z1-z4_sierra.dmm`: **5**
- [ ] **Дисперсер (`DisperserConsole`)**
  - Тип: `/obj/machinery/computer/ship/disperser`
  - Текущий UI: NanoUI (`disperser.tmpl`) — [`code/modules/overmap/disperser/disperser_console.dm`](../../../code/modules/overmap/disperser/disperser_console.dm)
- [ ] **Управление ПВО и турелями (`PointDefenseControl`, `TurretControl`)**
  - Тип: `/obj/machinery/pointdefense_control`, `/obj/machinery/turretid`, `/obj/machinery/porta_turret`
  - Текущий UI: NanoUI (`pointdefense_control.tmpl`, `turret_control.tmpl`) — [`pointdefense.dm`](../../../code/modules/pointdefense/pointdefense.dm), [`turret_control.dm`](../../../code/game/machinery/turret_control.dm), [`portable_turret.dm`](../../../code/game/machinery/portable_turret.dm)
- [ ] **Терминалы авторизации кейкартами (`KeycardAuth`)**
  - Тип: `/obj/machinery/keycard_auth`
  - Текущий UI: HTML (`show_browser`) — [`mods/_master_files/code/modules/security levels/keycard authentication.dm`](../../../mods/_master_files/code/modules/security%20levels/keycard%20authentication.dm)
  - На карте `z1-z4_sierra.dmm`: **9**

---

## Этап 3. Медицина, химия и вирусология

Самая нагруженная отделовая группа в течение всего раунда.

- [ ] **Слиперы (`Sleeper`)**
  - Тип: `/obj/machinery/sleeper` (+ `/obj/machinery/sleeper/mounted`, `/obj/machinery/sleeper/survival_pod`)
  - Текущий UI: NanoUI (`sleeper.tmpl`, `mods-stasis.tmpl`) — [`Sleeper.dm`](../../../code/game/machinery/Sleeper.dm), [`mods/mechs_by_shegar/code/equipment/medical/sleeper.dm`](../../../mods/mechs_by_shegar/code/equipment/medical/sleeper.dm), [`packs/infinity/machinery/survival_pod.dm`](../../../packs/infinity/machinery/survival_pod.dm)
  - На карте `z1-z4_sierra.dmm`: **16**
- [ ] **Криокапсула (`Cryo`)**
  - Тип: `/obj/machinery/atmospherics/unary/cryo_cell`
  - Текущий UI: NanoUI (`cryo.tmpl`) — [`code/game/machinery/cryo.dm`](../../../code/game/machinery/cryo.dm)
  - На карте `z1-z4_sierra.dmm`: **1** (ключевой аппарат реанимации)
- [ ] **Химмастер (`ChemMaster`)**
  - Тип: `/obj/machinery/chem_master`
  - Текущий UI: NanoUI (`chemmaster.tmpl`) — [`code/modules/reagents/Chemistry-Machinery.dm`](../../../code/modules/reagents/Chemistry-Machinery.dm)
  - На карте `z1-z4_sierra.dmm`: **7**
- [ ] **Монитор жизненных показателей и операционный компьютер (`VitalsMonitor` / `OperatingComputer`)**
  - Тип: `/obj/machinery/vitals_monitor`, `/obj/machinery/computer/operating`
  - Текущий UI: NanoUI (`mods-vitals_monitor.tmpl`) — [`vitals_monitor.dm`](../../../code/game/machinery/vitals_monitor.dm), [`Operating.dm`](../../../code/game/machinery/computer/Operating.dm)
  - На карте `z1-z4_sierra.dmm`: **4** + **3**
- [ ] **Сканер тела и дисплей (`BodyScanner`, `BodyScanDisplay`)**
  - Тип: `/obj/machinery/body_scanconsole`, `/obj/machinery/body_scan_display`
  - Текущий UI: NanoUI (`body_scanner.tmpl`, `body_scan_display.tmpl`) — [`body_scanner_console.dm`](../../../code/game/machinery/body_scanner_console.dm), [`body_scanner_display.dm`](../../../code/game/machinery/body_scanner_display.dm)
  - На карте `z1-z4_sierra.dmm`: **3** консоли
- [ ] **Вакцинный синтезатор (`VaccineSynthesizer`)**
  - Тип: `/obj/machinery/computer/curer`
  - Текущий UI: NanoUI (`mods-vaccine_synthesizer.tmpl`) — [`mods/virusology/code/curer.dm`](../../../mods/virusology/code/curer.dm)
- [ ] **Изоляционная центрифуга (`IsolationCentrifuge`)**
  - Тип: `/obj/machinery/computer/centrifuge`
  - Текущий UI: NanoUI (`mods-isolation_centrifuge.tmpl`) — [`mods/virusology/code/machinery/centrifuge.dm`](../../../mods/virusology/code/machinery/centrifuge.dm)
- [ ] **Сплайсер болезней (`DiseaseSplicer`)**
  - Тип: `/obj/machinery/computer/diseasesplicer`
  - Текущий UI: NanoUI (`mods-disease_splicer.tmpl`) — [`mods/virusology/code/machinery/diseasesplicer.dm`](../../../mods/virusology/code/machinery/diseasesplicer.dm)
- [ ] **Инкубатор чашек (`DishIncubator`)**
  - Тип: `/obj/machinery/disease2/incubator`
  - Текущий UI: NanoUI (`mods-dish_incubator.tmpl`) — [`mods/virusology/code/machinery/dishincubator.dm`](../../../mods/virusology/code/machinery/dishincubator.dm)
- [ ] **Патогенный изолятор (`PathogenicIsolator`)**
  - Тип: `/obj/machinery/disease2/isolator`
  - Текущий UI: NanoUI (`mods-pathogenic_isolator.tmpl`) — [`mods/virusology/code/machinery/isolator.dm`](../../../mods/virusology/code/machinery/isolator.dm)

---

## Этап 4. Инженерия, энергетика и атмос

Самая большая по количеству объектов на карте группа машин.

- [ ] **Переносной скраббер (`PortableScrubber`)**
  - Тип: `/obj/machinery/portable_atmospherics/powered/scrubber`
  - Текущий UI: NanoUI (`portscrubber.tmpl`) — [`code/game/machinery/atmoalter/scrubber.dm`](../../../code/game/machinery/atmoalter/scrubber.dm)
  - На карте `z1-z4_sierra.dmm`: **39**
- [ ] **Газовые канистры (`Canister`)**
  - Тип: `/obj/machinery/portable_atmospherics/canister`
  - Текущий UI: NanoUI (`canister.tmpl`) — [`code/game/machinery/atmoalter/canister.dm`](../../../code/game/machinery/atmoalter/canister.dm)
  - На карте `z1-z4_sierra.dmm`: **130**
- [ ] **Трубные насосы (`AtmosPump` / `GasPump`)**
  - Тип: `/obj/machinery/atmospherics/binary/pump`
  - Текущий UI: NanoUI (`gas_pump.tmpl`) — [`code/modules/atmospherics/components/binary_devices/pump.dm`](../../../code/modules/atmospherics/components/binary_devices/pump.dm)
  - На карте `z1-z4_sierra.dmm`: **130**
- [ ] **Зональная атмо-консоль (`AtmosControl` / `AirControl`)**
  - Тип: `/obj/machinery/computer/air_control` (+ `atmoscontrol`, `atmos_alert`, `station_alert`)
  - Текущий UI: NanoUI (`atmosconsole.tmpl` и др.) — [`atmo_control.dm`](../../../code/game/machinery/atmo_control.dm), [`atmos_control.dm`](../../../code/game/machinery/computer/atmos_control.dm), [`atmos_alert.dm`](../../../code/game/machinery/computer/atmos_alert.dm), [`station_alert.dm`](../../../code/game/machinery/computer/station_alert.dm)
  - На карте `z1-z4_sierra.dmm`: **31** + **4** + **2**
- [ ] **Настенный кислородный насос (`OxygenPump`)**
  - Тип: `/obj/machinery/oxygen_pump`
  - Текущий UI: NanoUI (`Oxygen_pump.tmpl`) — [`code/game/machinery/oxygen_pump.dm`](../../../code/game/machinery/oxygen_pump.dm)
  - На карте `z1-z4_sierra.dmm`: **14**
- [ ] **Холодильники / нагреватели труб (`Freezer` / `Heater`)**
  - Тип: `/obj/machinery/atmospherics/unary/freezer`, `/obj/machinery/atmospherics/unary/heater`
  - Текущий UI: NanoUI (`freezer.tmpl`) — [`cold_sink.dm`](../../../code/modules/atmospherics/components/unary/cold_sink.dm), [`heat_source.dm`](../../../code/modules/atmospherics/components/unary/heat_source.dm)
  - На карте `z1-z4_sierra.dmm`: **9** (5 + 4)
- [ ] **Прочие атмосферные устройства труб (`PressureRegulator`, `OmniFilter`, `OmniMixer`, `Oxyregenerator`, `GasExtractor`, `OutletInjector`)**
  - Текущий UI: NanoUI (`pressure_regulator.tmpl`, `omni_filter.tmpl`, `omni_mixer.tmpl`, `oxyregenerator.tmpl`, `gas_extractor.tmpl`, `injector.tmpl`)
- [ ] **Портативный генератор PACMAN (`PacmanGenerator`)**
  - Тип: `/obj/machinery/power/port_gen/pacman`
  - Текущий UI: NanoUI (`pacman.tmpl`) + legacy `show_browser` — [`code/modules/power/port_gen.dm`](../../../code/modules/power/port_gen.dm)
  - На карте `z1-z4_sierra.dmm`: **17**
- [ ] **Батарейная стойка / PSU (`BatteryRack`)**
  - Тип: `/obj/machinery/power/smes/batteryrack`
  - Текущий UI: NanoUI (`psu.tmpl`) — [`code/modules/power/cell_rack.dm`](../../../code/modules/power/cell_rack.dm)
  - На карте `z1-z4_sierra.dmm`: **2**
- [ ] **Консоль солнечных панелей (`SolarControl`)**
  - Тип: `/obj/machinery/power/solar_control`
  - Текущий UI: HTML (`datum/browser`) — [`code/modules/power/solar.dm`](../../../code/modules/power/solar.dm)
  - На карте `z1-z4_sierra.dmm`: **4**
- [ ] **Термоэлектрический генератор и турбина (`PowerGenerator`, `Turbine`)**
  - Тип: `/obj/machinery/power/generator`, `/obj/machinery/power/turbine`
  - Текущий UI: NanoUI (`generator.tmpl` — [`generator.dm`](../../../code/modules/power/generator.dm)), HTML ([`turbine.dm`](../../../code/modules/power/turbine.dm))
- [ ] **Генератор гравитации (`GravityGenerator`)**
  - Тип: `/obj/machinery/gravity_generator/main`
  - Текущий UI: NanoUI (`mods-gravgen.tmpl`) — [`mods/machinery/code/gravity_generator/base.dm`](../../../mods/machinery/code/gravity_generator/base.dm)
- [ ] **Bluespace Drive и консоль (`BluespaceDrive`)**
  - Тип: `/obj/machinery/bluespace_drive`, `/obj/machinery/computer/bluespace_drive_console`
  - Текущий UI: NanoUI (`bluespace_drive.tmpl`) — [`bluespace_drive.dm`](../../../mods/machinery/code/bluespace_drive/bluespace_drive.dm), [`bluespace_console.dm`](../../../mods/machinery/code/bluespace_drive/bluespace_console.dm)
- [ ] **Термоядерный реактор R-UST и старый щит (`FusionConsoles`, `KineticHarvester`, `ShieldWallGen`)**
  - Текущий UI: NanoUI (`fusion_core_control.tmpl`, `fusion_gyrotron_control.tmpl`, `fusion_injector_control.tmpl`, `kinetic_harvester.tmpl`, `shield.tmpl`)

---

## Этап 5. Наука (R&D), производство, ботаника, СБ и сервис

- [ ] **Автолат и фабрикаторы (`Fabricator` / `Autolathe`)**
  - Тип: `/obj/machinery/fabricator` (+ клонатор дисков и анализатор рецептов)
  - Текущий UI: NanoUI (`mods-autolathe*.tmpl`, `mods-autolathe_disk_cloner.tmpl`, `mods-recipe_analyzer.tmpl`) — [`autolathe.dm`](../../../mods/RnD/code/machinery/autolathe.dm), [`autolathe_disk_cloner.dm`](../../../mods/RnD/code/machinery/autolathe_disk_cloner.dm), [`recipe_analyzer.dm`](../../../mods/RnD/code/machinery/recipe_analyzer.dm)
  - На карте `z1-z4_sierra.dmm`: **19** фабрикаторов
- [ ] **R&D-консоль и серверы (`RdConsole`, `RdServerControl`)**
  - Тип: `/obj/machinery/computer/rdconsole`, `/obj/machinery/r_n_d/server`, `/obj/machinery/computer/rdservercontrol`
  - Текущий UI: NanoUI (`mods-rdconsole.tmpl`, `mods-rdserver_panel.tmpl`, `rdservercontrol.tmpl`) — [`rdconsole.dm`](../../../mods/RnD/code/machinery/rdconsole.dm), [`server.dm`](../../../mods/RnD/code/machinery/server.dm)
- [ ] **Фабрикатор и консоль роботов (`Mechfab`, `RoboticsControl`)**
  - Тип: `/obj/machinery/robotics_fabricator`, `/obj/machinery/computer/robotics`
  - Текущий UI: NanoUI (`mechfab.tmpl`, `robot_control.tmpl`) — [`robotics_fabricator.dm`](../../../code/game/machinery/robotics_fabricator.dm), [`robot.dm`](../../../code/game/machinery/computer/robot.dm)
- [ ] **Спектрометр, анализатор артефактов и теленаука (`Geoscanner`, `Telescience`)**
  - Тип: `/obj/machinery/radiocarbon_spectrometer`, `/obj/machinery/artifact_analyser`, `/obj/machinery/computer/telescience`
  - Текущий UI: NanoUI (`geoscanner.tmpl` — [`geosample_scanner.dm`](../../../mods/RnD/code/xenoarch/geosample_scanner.dm), [`artifact_analyser.dm`](../../../mods/RnD/code/xenoarch/artifact_analyser.dm)), HTML ([`telesci_computer.dm`](../../../mods/machinery/code/telesci_by_TT/telesci_computer.dm))
- [ ] **Банк семян (`SeedStorage`)**
  - Тип: `/obj/machinery/seed_storage`
  - Текущий UI: NanoUI (`seed_storage.tmpl`) — [`code/modules/hydroponics/seed_storage.dm`](../../../code/modules/hydroponics/seed_storage.dm)
  - На карте `z1-z4_sierra.dmm`: **6**
- [ ] **Биогенератор (`Biogenerator`)**
  - Тип: `/obj/machinery/biogenerator`
  - Текущий UI: NanoUI (`biogenerator.tmpl`) — [`code/game/machinery/biogenerator.dm`](../../../code/game/machinery/biogenerator.dm)
  - На карте `z1-z4_sierra.dmm`: **2**
- [ ] **Машины ксеноботаники (`BotanyIsolator`, `BotanyEditor`)**
  - Тип: `/obj/machinery/botany/extractor`, `/obj/machinery/botany/editor`
  - Текущий UI: NanoUI (`mods-botany_isolator.tmpl`, `mods-botany_editor.tmpl` в [`botanicmachines.dm`](../../../mods/RnD/code/xenobot/botanicmachines.dm); базовые в [`seed_machines.dm`](../../../code/modules/hydroponics/seed_machines.dm))
  - На карте `z1-z4_sierra.dmm`: **2**
- [ ] **Бриг-таймер (`BrigTimer`)**
  - Тип: `/obj/machinery/door_timer`
  - Текущий UI: NanoUI (`mods-brig_timer.tmpl` — [`door_timer_integration.dm`](../../../mods/case_dossier/code/door_timer_integration.dm))
  - На карте `z1-z4_sierra.dmm`: **3**
- [ ] **ДНК-сканер и консоль заключённых (`DnaForensics`, `PrisonerConsole`)**
  - Тип: `/obj/machinery/computer/dnaforensics`, `/obj/machinery/computer/prisoner`
  - Текущий UI: NanoUI (`dnaforensics.tmpl` — [`dnascanner.dm`](../../../code/modules/detectivework/microscope/dnascanner.dm)), HTML ([`prisoner.dm`](../../../code/game/machinery/computer/prisoner.dm))
- [ ] **Тележка уборщика (`JanitorCart`)**
  - Тип: `/obj/structure/janitorialcart`
  - Текущий UI: NanoUI (`janitorcart.tmpl`) — [`code/game/objects/structures/janicart.dm`](../../../code/game/objects/structures/janicart.dm)
- [ ] **База банковских аккаунтов (`AccountsTerminal`)**
  - Тип: `/obj/machinery/computer/account_database`
  - Текущий UI: NanoUI (`accounts_terminal.tmpl`) — [`code/modules/economy/Accounts_DB.dm`](../../../code/modules/economy/Accounts_DB.dm)
- [ ] **Телекоммы: настройка, логи и трафик (`Telecomms`)**
  - Тип: `/obj/machinery/telecomms` + мониторы/логи
  - Текущий UI: NanoUI (`mods-telecomms.tmpl`), HTML (`telemonitor.dm`, `logbrowser.dm`, `traffic_control.dm`)
  - На карте `z1-z4_sierra.dmm`: **20** машин телекомма
- [ ] **Релей NTNet и ядерная бомба (`NtnetRelay`, `NuclearBomb`)**
  - Текущий UI: NanoUI (`ntnet_relay.tmpl`, `nuclear_bomb.tmpl`)
- [ ] **Сервис и развлечения (`Arcade`, `Icecream`, `Casino` / `Roulette`, `Holodeck`)**
  - Текущий UI: HTML (`arcade.dm`, `arcade_orion.dm`, `icecream.dm`, `HolodeckControl.dm`) и NanoUI (`mods/newUI/code/casino.dm`, `roulette.dm`)

---

## Этап 6. Экипировка, роли, синтетики, инструменты и антаги

- [ ] **Хардсьюты / RIG (`RigSuit`)**
  - Тип: `/obj/item/rig`
  - Текущий UI: NanoUI (`hardsuit.tmpl`) — [`code/modules/clothing/spacesuits/rig/rig.dm`](../../../code/modules/clothing/spacesuits/rig/rig.dm)
- [ ] **Аплинк синдиката и ID-карта агента (`Uplink`, `AgentIdCard`)**
  - Тип: `/obj/item/device/uplink`, `/obj/item/card/id/syndicate`
  - Текущий UI: NanoUI (`uplink.tmpl`, `agent_id_card.tmpl`) — [`uplink.dm`](../../../code/game/objects/items/devices/uplink.dm), [`cards_ids_syndicate.dm`](../../../code/game/objects/items/weapons/cards_ids_syndicate.dm)
- [ ] **Эволюция генокрада (`ChangelingEvolution`)**
  - Тип: `/datum/managed_browser/changelingevolution`
  - Текущий UI: HTML (`datum/managed_browser`) — [`code/datums/managed_browsers/changelingevolution.dm`](../../../code/datums/managed_browsers/changelingevolution.dm)
- [ ] **Законы ИИ/боргов (`LawManager`)**
  - Тип: `/datum/nano_module/law_manager`
  - Текущий UI: NanoUI (`law_manager.tmpl`) — [`code/modules/nano/modules/law_manager.dm`](../../../code/modules/nano/modules/law_manager.dm)
- [ ] **Борг-гипоспрей (`BorgHypospray`) и диагностика/модули роботов**
  - Тип: `/obj/item/reagent_containers/borghypo`
  - Текущий UI: NanoUI (`borghypo.tmpl` — [`borghypo.dm`](../../../code/modules/reagents/reagent_containers/borghypo.dm)), HTML (`robot.dm`, `drone_items.dm`)
- [ ] **Карта ИИ (`AiCard`)**
  - Тип: `/obj/item/aicard`
  - Текущий UI: NanoUI (`aicard.tmpl`) — [`code/game/objects/items/devices/aicard.dm`](../../../code/game/objects/items/devices/aicard.dm)
- [ ] **pAI: карта, рекрутинг и софт (`PaiCard`, `PaiInterface` + модули)**
  - Текущий UI: HTML (`paicard.dm`, `recruit.dm`), NanoUI (`pai_interface.tmpl`, `pai_atmosphere.tmpl`, `pai_directives.tmpl`, `pai_doorjack.tmpl`, `crew_manifest.tmpl`)
- [ ] **Кандалы IPC (`IpcShackles`)**
  - Тип: `/obj/item/organ/internal/shackles`
  - Текущий UI: NanoUI (`mods-shackle.tmpl`) — [`mods/ipc_mods/code/ipc.dm`](../../../mods/ipc_mods/code/ipc.dm)
- [ ] **EFTPOS и голоордер (`Eftpos`, `Holowarrant`)**
  - Текущий UI: HTML (`show_browser`) — [`EFTPOS.dm`](../../../code/modules/economy/EFTPOS.dm), [`holowarrant.dm`](../../../code/game/objects/items/devices/holowarrant.dm)
- [ ] **RPD и диспенсер труб (`Rpd`, `PipeDispenser`)**
  - Текущий UI: HTML (`datum/browser`) — [`RPD.dm`](../../../code/game/objects/items/weapons/RPD.dm), [`pipe_dispenser.dm`](../../../code/game/machinery/pipe/pipe_dispenser.dm)
- [ ] **GPS, бумбокс, глушилки и клапан переноса**
  - Текущий UI: NanoUI (`gps.tmpl`, `boombox.tmpl`, `radio_jammer.tmpl`, `suit_sensor_jammer.tmpl`, `transfer_valve.tmpl`)
- [ ] **Синтезируемые инструменты и редакторы (`Synthesizer`, `PianoRoll`, `SongEditor` и др.)**
  - Текущий UI: NanoUI (`synthesizer.tmpl`, `piano_window_interface.tmpl`, `song_editor.tmpl`, `echo_editor.tmpl`, `env_editor.tmpl`, `visualizer.tmpl`, `song_usage_info.tmpl`)
- [ ] **Интегральные схемы (`IntegratedCircuits`)**
  - Текущий UI: HTML (`show_browser`) — [`code/modules/integrated_electronics/core/`](../../../code/modules/integrated_electronics/core)
- [ ] **Меню скиллов и языки (`SkillUi`, `Languages`)**
  - Текущий UI: NanoUI (`skill_ui*.tmpl`), HTML (`language.dm`)
- [ ] **Медицинские/ручные сканеры, диктофон, сейфы и ассемблеры**
  - Текущий UI: HTML (`_scanner.dm`, `taperecorder.dm`, `safe.dm`, `secure.dm`, `infrared.dm`, `proximity.dm`, `timer.dm`, `signaler.dm`)

---

## Техдолг по уже портированным интерфейсам

- [ ] **Батарейная стойка `/obj/machinery/power/smes/batteryrack`** — унаследована от `smes` (`Smes.tsx`), но в [`cell_rack.dm`](../../../code/modules/power/cell_rack.dm#L251) переопределяет `interface_interact()` на NanoUI (`psu.tmpl`).
- [ ] **Центком-факс `/obj/machinery/photocopier/faxmachine/centcomm`** — в [`maps/sierra/machinery/machinery.dm`](../../../maps/sierra/machinery/machinery.dm#L163) переопределяет `attack_hand()` старым HTML `show_browser()`.
- [ ] **Глагол `eject()` у кассетного джукбокса** — в [`mods/jukebox_tapes/code/jukebox.dm`](../../../mods/jukebox_tapes/code/jukebox.dm#L26) всё ещё вызывает `jukebox.ui_interact(usr)` вместо `tgui_interact`.

---

## За рамками этого роадмапа (отдельные треки)

1. **NTOS (`NtosShell` + ~31 программа модульных компьютеров)** — требует единой оболочки-контейнера для окон программ в [`NtosShell`](../frontend/packages/tgui/interfaces/NtosShell).
2. **Лобби и редактор персонажа (`preferences`, `starmap`, `joinpanel`, `manifest`)** — в TGUI пока переведены только модалки ввода, основное окно настроек и лобби на HTML/NanoUI.
3. **Читалки документов (`paper`, `folders`, `clipboard`, `book`, `photography`, `noticeboards`)** — статичный/полустатичный контент.
4. **Админские и билдмод-панели (`ViewVariables`, `admin.dm`, `permissionedit`, `buildmode`, `xeno_whitelist`, мод-панели)** — OOC-инструментарий.
