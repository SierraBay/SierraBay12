
#### Список PRов:

- https://github.com/SierraBay/SierraBay12/pull/1583
<!--
  Ссылки на PRы, связанные с модом:
  - Создание
  - Большие изменения
-->

<!-- Название мода. Не важно на русском или на английском. -->
## tajara

ID мода: MODPACK_TAJARA
<!--
  Название модпака прописными буквами, СОЕДИНЁННЫМИ_ПОДЧЁРКИВАНИЕМ,
  которое ты будешь использовать для обозначения файлов.
-->

### Описание мода

Таяра. Ксенораса прямоходящих кошачьих.
<!--
  Что он делает, что добавляет: что, куда, зачем и почему - всё здесь.
  А также любая полезная информация.
-->

### Изменения *кор кода*

- `code/unit_tests/icon_tests.dm`: `/datum/unit_test/icon_test/posters_shall_have_icon_states/start_test()`
- `code/modules/organs/external/_external_icons.dm`: `/obj/item/organ/external/on_update_icon()`
- `code/modules/organs/external/head.dm`: `/obj/item/organ/external/head/get_hair_icon()`
- `code/modules/sprite_accessories/_accessory_markings.dm`: `/datum/sprite_accessory/marking/var/gendered_parts`
- `code/modules/sprite_accessories/_accessory_hair.dm`: `/datum/sprite_accessory/hair/proc/get_covered_style()`
<!--
  Если вы редактировали какие-либо процедуры или переменные в кор коде,
  они должны быть указаны здесь.
  Нужно указать и файл, и процедуры/переменные.

  Изменений нет - напиши "Отсутствуют"
-->

### Оверрайды

- `mods/tajara/code/clothing/clothing.dm`:
  - `/obj/item/clothing/mask/Initialize()`
  - `/obj/item/clothing/mask/use_spritesheet()`
  - `/obj/item/clothing/mask/bandana/equipped()`
  - `/obj/item/clothing/under/get_gender_suffix()`
  - `/obj/item/clothing/under/get_icon_state()`
  - `/obj/item/clothing/under/use_spritesheet()`
- `mods/tajara/code/ears.dm`:
  - `/obj/item/organ/external/head/get_icon_key()`
  - `/obj/item/organ/external/head/on_update_icon()`
  - `/mob/living/carbon/human/update_hair()`
  - `/obj/item/clothing/mask/update_clothing_icon()`
<!--
  Если ты добавлял новый модульный оверрайд, его нужно указать здесь.
  Здесь указываются оверрайды в твоём моде и папке `_master_files`

  Изменений нет - напиши "Отсутствуют"
-->

### Дефайны

- `mods\tajara\code\datum\_defines.dm`:
  - `CULTURE_TAJARAN`
  - `FACTION_TAJARAN_HADII`
  - `FACTION_TAJARAN_KAYTAM`
  - `FACTION_TAJARAN_NAZKIIN`
  - `FACTION_TAJARAN_KAYTAM_KSD`
  - `FACTION_TAJARAN_SHISHI`
  - `FACTION_TAJARAN_JAR`
  - `FACTION_TAJARAN_OTHER`
  - `HOME_SYSTEM_AHDOMAI`

<!--
  Если требовалось добавить какие-либо дефайны, укажи файлы,
  в которые ты их добавил, а также перечисли имена.
  И то же самое, если ты используешь дефайны, определённые другим модом.

  Не используешь - напиши "Отсутствуют"
-->

### Используемые файлы, не содержащиеся в модпаке

- Отсутствуют
<!--
  Будь то немодульный файл или модульный файл, который не содержится в папке,
  принадлежащей этому конкретному моду, он должен быть упомянут здесь.
  Хорошими примерами являются иконки или звуки, которые используются одновременно
  несколькими модулями, или что-либо подобное.
-->

### Авторы:

LordNest
<!--
  Здесь находится твой никнейм
  Если работал совместно - никнеймы тех, кто помогал.
  В случае порта чего-либо должна быть ссылка на источник.
-->
