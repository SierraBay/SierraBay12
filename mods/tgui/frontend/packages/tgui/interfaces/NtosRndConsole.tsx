import { Box, Button, NoticeBox, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts/NtosWindow';
import { sanitizeText } from '../sanitize';
import {
  Analyzer,
  Connection,
  Corporations,
  DesignCatalog,
  Fabricator,
  LabEquipment,
  NtosDesignConsoleData,
  Research,
  Technology,
} from './NtosDesignConsole';
import type { RndMissionObjective } from './NtosRndMissionTracker';

type Mission = {
  ref: string;
  title: string;
  description: string;
  corp_name: string;
  site_name: string;
  mission_type: string;
  state: number;
  can_submit: BooleanLike;
  objectives: RndMissionObjective[];
};

type Evidence = {
  id: string;
  filename: string;
  scan_area?: string;
};

type NtosRndConsoleData = NtosDesignConsoleData & {
  tech_trees?: { id: string; name: string; level: number; maxlevel: number }[];
  missions?: Mission[];
  rdf_files?: Evidence[];
  photo_files?: Evidence[];
};

const stationTabs = [
  { value: 'main', label: 'Лаборатория', icon: 'flask' },
  { value: 'tech_trees', label: 'Технологии', icon: 'diagram-project' },
  { value: 'missions', label: 'Контракты', icon: 'clipboard-list' },
  { value: 'corps', label: 'Корпорации', icon: 'building' },
];

const laptopTabs = [
  { value: 'designs', label: 'Чертежи', icon: 'folder-open' },
  {
    value: 'corps',
    label: 'Корпоративные технологии',
    icon: 'diagram-project',
  },
];

export const NtosRndConsole = () => {
  const { act, data } = useBackend<NtosRndConsoleData>();
  const screen = data.lite ? data.dt_screen : data.screen;
  const tabs = data.lite ? laptopTabs : stationTabs;

  return (
    <NtosWindow title="R&D Console" width={1080} height={760}>
      <NtosWindow.Content scrollable>
        {screen === 'working' ? (
          <NoticeBox info>Выполняется операция…</NoticeBox>
        ) : screen === 'locked' ? (
          <NoticeBox>
            Консоль заблокирована.{' '}
            <Button icon="unlock" onClick={() => act('unlock')}>
              Разблокировать
            </Button>
          </NoticeBox>
        ) : (
          <>
            <Box mb={1}>
              {tabs.map(({ value, label, icon }) => (
                <Button
                  key={value}
                  icon={icon}
                  selected={screen === value}
                  onClick={() => act('go_screen', { value })}
                >
                  {label}
                </Button>
              ))}
            </Box>
            {screen === 'main' ? (
              <Laboratory />
            ) : (
              <>
                <Connection />
                {screen === 'tech_trees' ||
                (data.lite && screen === 'corps') ? (
                  <Technology />
                ) : screen === 'missions' ? (
                  <Contracts />
                ) : screen === 'corps' ? (
                  <Corporations />
                ) : screen === 'designs' ||
                  screen === 'disk_management_designs' ? (
                  <DesignCatalog key={screen} />
                ) : screen === 'protolathe' ||
                  screen === 'circuit_imprinter' ? (
                  <Fabricator key={screen} />
                ) : null}
              </>
            )}
          </>
        )}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

const Laboratory = () => {
  const { data } = useBackend<NtosRndConsoleData>();
  return (
    <div
      style={{
        display: 'grid',
        alignItems: 'start',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 26rem), 1fr))',
        gap: '0.75rem',
      }}
    >
      <Box>
        <Analyzer />
        <Research />
      </Box>
      <Box>
        <LabEquipment researchConsole />
        <Connection />
        {!!data.tech_trees?.length && (
          <Section title="Уровни технологий">
            {data.tech_trees.map((tech) => (
              <Stack key={tech.id} justify="space-between">
                <Stack.Item>{sanitizeText(tech.name, [])}</Stack.Item>
                <Stack.Item bold>
                  {tech.level}/{tech.maxlevel}
                </Stack.Item>
              </Stack>
            ))}
          </Section>
        )}
      </Box>
    </div>
  );
};

const Contracts = () => {
  const { act, data } = useBackend<NtosRndConsoleData>();
  const missions = data.missions ?? [];
  const eligibleMissions = missions.filter((mission) => mission.can_submit);
  return (
    <>
      <Section
        title="Корпоративные контракты"
        buttons={
          <Button icon="print" onClick={() => act('print_missions')}>
            Печать
          </Button>
        }
      >
        {!missions.length && <NoticeBox>Активных контрактов нет.</NoticeBox>}
        {missions.map((mission) => (
          <Section key={mission.ref} title={sanitizeText(mission.title, [])}>
            <Box bold>
              {sanitizeText(mission.corp_name, [])} ·{' '}
              {sanitizeText(mission.site_name, [])}
            </Box>
            <Box mb={1} color={mission.state >= 3 ? 'good' : 'average'}>
              {mission.state >= 3
                ? 'Выполнен'
                : mission.mission_type === 'complex'
                  ? 'Сложный · в процессе'
                  : 'Простой · в процессе'}
            </Box>
            <Box preserveWhitespace>
              {sanitizeText(mission.description, [])}
            </Box>
            {mission.objectives.map((objective, index) => (
              <Stack key={index} mt={0.5}>
                <Stack.Item grow>
                  {sanitizeText(objective.description, [])}
                </Stack.Item>
                <Stack.Item color={objective.completed ? 'good' : 'average'}>
                  {sanitizeText(objective.status, [])}
                </Stack.Item>
              </Stack>
            ))}
          </Section>
        ))}
      </Section>
      <Section title="Материалы для отчёта">
        {!data.has_disk ? (
          <NoticeBox>Вставьте диск со сканами RDF или фотографиями.</NoticeBox>
        ) : (
          <>
            {!!data.disk_read_only && (
              <NoticeBox>Диск доступен только для чтения.</NoticeBox>
            )}
            <EvidenceFiles
              title="Сканы RDF"
              action="submit_rdf"
              files={data.rdf_files}
              missions={eligibleMissions}
            />
            <EvidenceFiles
              title="Фотографии"
              action="submit_photo"
              files={data.photo_files}
              missions={eligibleMissions}
            />
          </>
        )}
      </Section>
    </>
  );
};

const EvidenceFiles = ({
  title,
  action,
  files,
  missions,
}: {
  title: string;
  action: 'submit_rdf' | 'submit_photo';
  files?: Evidence[];
  missions: Mission[];
}) => {
  const { act, data } = useBackend<NtosRndConsoleData>();
  return (
    <Section title={title}>
      {!files?.length && <Box>На диске нет файлов этого типа.</Box>}
      {files?.map((file) => (
        <Box key={file.id} mb={1}>
          <Box bold>
            {sanitizeText(file.filename, [])}
            {file.scan_area && ` · ${sanitizeText(file.scan_area, [])}`}
          </Box>
          {missions.map((mission) => (
            <Button
              key={mission.ref}
              icon="upload"
              disabled={!!data.disk_read_only}
              onClick={() =>
                act(action, { value: file.id, mission: mission.ref })
              }
            >
              {sanitizeText(mission.title, [])}
            </Button>
          ))}
        </Box>
      ))}
    </Section>
  );
};
