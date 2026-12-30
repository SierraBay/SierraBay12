import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CrewManifestBody, type ManifestDepartment } from './NtosCrewManifest';

type CrewManifestData = {
  station_name?: string | null;
  ooc?: boolean | number;
  departments?: ManifestDepartment[];
};

export const CrewManifest = () => {
  const { data } = useBackend<CrewManifestData>();
  const { station_name, departments = [] } = data;

  const title = station_name
    ? `${station_name} — Crew Manifest`
    : 'Crew Manifest';

  return (
    <Window width={520} height={600} title={title}>
      <Window.Content scrollable>
        <CrewManifestBody departments={departments} />
      </Window.Content>
    </Window>
  );
};
