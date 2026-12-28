import { useState } from 'react';
import {
  Box,
  Button,
  ColorBox,
  Input,
  LabeledList,
  Modal,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AppearanceChangerData = {
  specimen: string;
  gender: string;
  pronouns: string;
  change_skin_tone: boolean;
  skin_tone: number;
  max_skin_tone?: number;
  change_skin_color: boolean;
  skin_color: string;
  change_eye_color: boolean;
  eye_color: string;
  change_hair_color: boolean;
  hair_color: string;
  change_facial_hair_color: boolean;
  facial_hair_color: string;
  change_race: boolean;
  species?: string[];
  change_gender: boolean;
  genders?: { name: string; key: string }[];
  change_pronouns: boolean;
  pronouns_list?: string[];
  change_hair: boolean;
  hair_styles?: string[];
  hair_style?: string;
  change_facial_hair: boolean;
  facial_hair_styles?: string[];
  facial_hair_style?: string;
  change_languages: boolean;
  languages?: string[];
  selected_languages?: string[];
};

type Picker = 'race' | 'hair' | 'facial_hair';

export const AppearanceChanger = () => {
  const { act, data } = useBackend<AppearanceChangerData>();
  const {
    specimen,
    gender,
    pronouns,
    change_skin_tone,
    skin_tone,
    change_race,
    species = [],
    change_gender,
    genders = [],
    change_pronouns,
    pronouns_list = [],
    change_hair,
    hair_styles = [],
    hair_style,
    change_facial_hair,
    facial_hair_styles = [],
    facial_hair_style,
    change_languages,
    languages = [],
    selected_languages = [],
  } = data;
  const selectedLanguageSet = new Set(selected_languages);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [search, setSearch] = useState('');

  const pickers = {
    race: {
      enabled: change_race,
      label: 'Species',
      current: specimen,
      options: species,
    },
    hair: {
      enabled: change_hair,
      label: 'Hairstyle',
      current: hair_style,
      options: hair_styles,
    },
    facial_hair: {
      enabled: change_facial_hair,
      label: 'Facial hair',
      current: facial_hair_style,
      options: facial_hair_styles,
    },
  };
  const activePicker =
    picker && pickers[picker].enabled ? pickers[picker] : null;
  const options =
    activePicker?.options.filter((option) =>
      option.toLowerCase().includes(search.trim().toLowerCase()),
    ) ?? [];
  const colorOptions = [
    {
      enabled: data.change_skin_color,
      label: 'Skin',
      color: data.skin_color,
      action: 'skin_color',
    },
    {
      enabled: data.change_eye_color,
      label: 'Eyes',
      color: data.eye_color,
      action: 'eye_color',
    },
    {
      enabled: data.change_hair_color,
      label: 'Hair',
      color: data.hair_color,
      action: 'hair_color',
    },
    {
      enabled: data.change_facial_hair_color,
      label: 'Facial hair',
      color: data.facial_hair_color,
      action: 'facial_hair_color',
    },
  ].filter((option) => option.enabled);

  const pickerRow = (key: Picker) => {
    const { enabled, label, current } = pickers[key];
    return (
      Boolean(enabled) && (
        <LabeledList.Item label={label}>
          <Button
            icon="list"
            onClick={() => {
              setSearch('');
              setPicker(key);
            }}
          >
            Choose {label.toLowerCase()} · {current || 'None'}
          </Button>
        </LabeledList.Item>
      )
    );
  };

  return (
    <Window width={420} height={420}>
      <Window.Content scrollable>
        {Boolean(change_hair || change_facial_hair) && (
          <Section title="Grooming">
            <LabeledList>
              {pickerRow('hair')}
              {pickerRow('facial_hair')}
            </LabeledList>
          </Section>
        )}
        {Boolean(
          change_race || change_gender || change_pronouns || change_skin_tone,
        ) && (
          <Section title="Appearance">
            <LabeledList>
              {pickerRow('race')}
              {Boolean(change_gender) && (
                <LabeledList.Item label="Gender">
                  {genders.map(({ name, key }) => (
                    <Button
                      key={key}
                      selected={gender === key}
                      onClick={() => act('gender', { gender: key })}
                    >
                      {name}
                    </Button>
                  ))}
                </LabeledList.Item>
              )}
              {Boolean(change_pronouns) && (
                <LabeledList.Item label="Pronouns">
                  {pronouns_list.map((option) => (
                    <Button
                      key={option}
                      selected={pronouns === option}
                      onClick={() => act('pronouns', { pronouns: option })}
                    >
                      {option}
                    </Button>
                  ))}
                </LabeledList.Item>
              )}
              {Boolean(change_skin_tone) && (
                <LabeledList.Item label="Skin tone">
                  <Button icon="palette" onClick={() => act('skin_tone')}>
                    {skin_tone}
                  </Button>
                </LabeledList.Item>
              )}
            </LabeledList>
          </Section>
        )}
        {colorOptions.length > 0 && (
          <Section title="Colors">
            <Stack wrap>
              {colorOptions.map(({ label, color, action }) => (
                <Stack.Item key={action}>
                  <Button icon="palette" onClick={() => act(action)}>
                    <ColorBox mr={0.5} color={color} />
                    {label}
                  </Button>
                </Stack.Item>
              ))}
            </Stack>
          </Section>
        )}
        {Boolean(change_languages) && (
          <Section title="Languages">
            {languages.map((name) => {
              const selected = selectedLanguageSet.has(name);
              return (
                <Button.Checkbox
                  key={name}
                  checked={selected}
                  onClick={() =>
                    act('language', {
                      language: name,
                      language_mode: selected ? 'rem' : 'add',
                    })
                  }
                >
                  {name}
                </Button.Checkbox>
              );
            })}
          </Section>
        )}
        {activePicker && picker && (
          <Modal width="320px">
            <Section
              title={`Choose ${activePicker.label.toLowerCase()}`}
              buttons={
                <Button
                  icon="times"
                  tooltip="Close picker"
                  onClick={() => setPicker(null)}
                />
              }
            >
              <Input
                fluid
                autoFocus
                value={search}
                placeholder="Search…"
                onInput={(_, value) => setSearch(value)}
              />
              <Box mt={1} maxHeight="200px" overflowY="auto">
                {options.length === 0 && (
                  <NoticeBox>No matching options.</NoticeBox>
                )}
                {options.map((option) => (
                  <Button
                    key={option}
                    fluid
                    selected={option === activePicker.current}
                    onClick={() => {
                      act(picker, { [picker]: option });
                      setPicker(null);
                    }}
                  >
                    {option}
                  </Button>
                ))}
              </Box>
            </Section>
          </Modal>
        )}
      </Window.Content>
    </Window>
  );
};
